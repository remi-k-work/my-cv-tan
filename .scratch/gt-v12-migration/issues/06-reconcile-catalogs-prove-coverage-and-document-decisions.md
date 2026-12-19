# 06: Reconcile v12 catalogs, prove coverage, and document decisions

**What to build:** The committed English and Polish v12 message-tree catalogs are reconciled with all migrated call sites, every translation is proven to survive with no unintended English fallback, the full repository verification gate is green, and the v12 architecture is recorded in the project's documentation.

**Blocked by:** 03, 04, 05.

**Status:** ready-for-agent

- [ ] Catalog generation runs only after all call sites are converted; the reconciled catalogs preserve every existing Polish translation and contain no silent source-fallback replacement.
- [ ] The now-unused standalone `Go to Slide` key is removed by generation while `More Info`, `Live Link`, and `Watch Video` remain where still used.
- [ ] The four new complete-label Polish entries are supplied from the existing fragment translations: `${{ role }}, ${{ company }} — Link na Żywo`, `${{ role }}, ${{ company }} — Zobacz Video`, `Przejdź do Slajdu ${{ number }}`, and `Więcej Informacji — ${{ role }}, ${{ company }}`.
- [ ] The translation-coverage suite understands v12 hash/message-tree dictionaries and preserves key-set parity, non-empty values, the declared identity allowlist, and the guarantee that Polish renders the committed Polish value while English renders the formatted source; samples cover `role`, `company`, `title`, and `number`, with no legacy fallback helper.
- [ ] Route-surface tests render with v12 provider/condition-store setup per locale against real dictionaries and pass, including localized route headings, root shell, and the simplified language-changer markup.
- [ ] Removed v11 APIs and internals are absent from source and tests: manual `initializeGT`, `gtFallback`, `getGTInternal`, `GTFunctionType`, snapshot/provider exports, `gtMiddleware`, and literal string-call translation.
- [ ] `npm run gt:validate`, `npm run gt:generate`, and `npm run gt:check` pass with committed catalogs; the full suite, type-check, lint, production build, and `git diff --check` pass.
- [ ] A manual smoke check confirms locale negotiation and the native full-page language switch in the running app; no browser test harness is added.
- [ ] ADR-0010 records the v12 integration, explicit dictionary-backed localizers, tagged-template split, native reload, disabled compiler stance, and local-only catalog workflow.
- [ ] ADR-0006 receives an amendment note for its stale v11 mechanics while its data-read language decision remains intact; the other ADRs remain untouched.
- [ ] The glossary adds **Message tree** and **Tagged translation** definitions under localization vocabulary.
