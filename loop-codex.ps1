# --- CONFIGURATION ---
$TotalRuns = 100

# Read the entire prompt from a .md file (raw formatting preserved)
$Prompt = Get-Content -Path "_scratchpad/prompt-7.md" -Raw

for ($i = 1; $i -le $TotalRuns; $i++) {
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host "👉 Iteration $i of $TotalRuns (Codex Exec | Fresh Context)" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Cyan

    # Runs Codex non-interactively with fresh context and auto-approvals
    codex --ask-for-approval never exec --sandbox workspace-write $Prompt

    # Brief delay between process exits and re-spawns
    Start-Sleep -Seconds 2
}

Write-Host "🎉 Finished all $TotalRuns iterations successfully!" -ForegroundColor Yellow