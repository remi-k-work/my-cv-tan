# --- CONFIGURATION ---
$TotalRuns = 100
# $Model = "nvidia/stepfun-ai/step-5-preview#high"
# $Model = "tokenharbor/deepseek-v4.1-flash:free#high"
# $Model = "nvidia/z-ai/glm-5.3-flash#thinking"
# $Model = "nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b#high"
# $Model = "nvidia/nemotron-3.5-lightning-30b-a3b#high"
# $Model = "nvidia/minimaxai/minimax-m3.1-flash#thinking"
# $Model = "nvidia/moonshotai/kimi-k3.1-pro#high"
# $Model = "nvidia/thinkingmachines/inkling-2-small#high"
# $Model = "nvidia/thinkingmachines/inkling-2-mini#high"
# $Model = "nvidia/poolside/laguna-xs-2.1#thinking"
$Model = "nvidia/qwen/qwen4-35b-a3b#thinking"
# $Model = "OpenRouter/prime-intellect/intellect-4:free#high"
# $Model = "OpenRouter/~z-ai/glm-latest:free#high"
$PromptFile = "_scratchpad\prompt-2.md"
$ContinuePrompt = "Continue where you left off from the previous attempt. Check your in-progress edits, complete the current step, and verify your changes."

# Retry & pacing settings
$MaxResumeAttemptsPerRun = 50
$BaseErrorSleepSeconds = 20
$MaxErrorSleepSeconds = 120
$SuccessSleepSeconds = 2

# Read the entire prompt from a .md file (raw formatting preserved)
$Prompt = Get-Content -Path $PromptFile -Raw

for ($i = 1; $i -le $TotalRuns; $i++) {
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host "👉 Iteration $i of $TotalRuns (Model: $Model | Fresh Context)" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Cyan

    $resumeCount = 0
    $runSucceeded = $false

    # Initial attempt for this loop iteration (fresh context)
    opencode run --agent build --auto --model $Model $Prompt
    $exitCode = $LASTEXITCODE

    if ($exitCode -eq 0) {
        $runSucceeded = $true
    }
    else {
        # If the process crashed (e.g., hit 10 retries on 429 / max_wait_ms), resume the session with backoff
        while ($resumeCount -lt $MaxResumeAttemptsPerRun) {
            $resumeCount++
            $sleepSeconds = [Math]::Min(
                $BaseErrorSleepSeconds * [Math]::Pow(2, $resumeCount - 1),
                $MaxErrorSleepSeconds
            )

            Write-Warning "Iteration $i exited with code $exitCode. Sleeping ${sleepSeconds}s before resuming session (resume $resumeCount of $MaxResumeAttemptsPerRun)..."
            Start-Sleep -Seconds $sleepSeconds

            opencode run --continue --agent build --auto --model $Model $ContinuePrompt
            $exitCode = $LASTEXITCODE

            if ($exitCode -eq 0) {
                $runSucceeded = $true
                break
            }
        }
    }

    if (-not $runSucceeded) {
        $finalBackoff = $MaxErrorSleepSeconds
        Write-Warning "Iteration $i still failed after $resumeCount --continue attempts (last exit code: $exitCode). Sleeping ${finalBackoff}s before starting next iteration..."
        Start-Sleep -Seconds $finalBackoff
    }
    else {
        Start-Sleep -Seconds $SuccessSleepSeconds
    }
}

Write-Host "🎉 Finished all $TotalRuns iterations!" -ForegroundColor Yellow