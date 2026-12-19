# 06: Reconcile v12 catalogs, prove coverage, and document decisions

**What to build:** The committed English and Polish v12 message-tree catalogs are reconciled with all migrated call sites, every translation is proven to survive with no unintended English fallback, the full repository verification gate is green, and the v12 architecture is recorded in the project's documentation.

**Blocked by:** 03, 04, 05.

**Status:** implemented

- [x] Catalog generation runs only after all call sites are converted; the reconciled catalogs preserve every existing Polish translation and contain no silent source-fallback replacement.
- [x] The now-unused standalone `Go to Slide` key is removed by generation while `More Info`, `Live Link`, and `Watch Video` remain where still used.
- [x] The four new complete-label Polish entries are supplied from the existing fragment translations: `${{ role }}, ${{ company }} — Link na Żywo`, `${{ role }}, ${{ company }} — Zobacz Video`, `Przejdź do Slajdu ${{ number }}`, and `Więcej Informacji — ${{ role }}, ${{ company }}`.
- [x] The translation-coverage suite understands v12 hash/message-tree dictionaries and preserves key-set parity, non-empty values, the declared identity allowlist, and the guarantee that Polish renders the committed Polish value while English renders the formatted source; samples cover `role`, `company`, `title`, and `number`, with no legacy fallback helper.
- [x] Route-surface tests render with v12 provider/condition-store setup per locale against real dictionaries and pass, including localized route headings, root shell, and the simplified language-changer markup.
- [x] Removed v11 APIs and internals are absent from source and tests: manual `initializeGT`, `gtFallback`, `getGTInternal`, `GTFunctionType`, snapshot/provider exports, `gtMiddleware`, and literal string-call translation.
- [x] `npm run gt:validate`, `npm run gt:generate`, and `npm run gt:check` pass with committed catalogs; the full suite, type-check, lint, production build, and `git diff --check` pass.
- [x] A manual smoke check confirms locale negotiation and the native full-page language switch in the running app; no browser test harness is added.
- [x] ADR-0010 records the v12 integration, explicit dictionary-backed localizers, tagged-template split, native reload, disabled compiler stance, and local-only catalog workflow.
- [x] ADR-0006 receives an amendment note for its stale v11 mechanics while its data-read language decision remains intact; the other ADRs remain untouched.
- [x] The glossary adds **Message tree** and **Tagged translation** definitions under localization vocabulary.

## Comments

- Implementation on 2026-12-19: regenerated the committed `src/_gt` catalogs after all surfaces were converted. The migration preserved all 103 legacy entries; `Go to Slide` was removed and only the four new complete-label keys were added. Supplied the Polish composed-label values from the existing fragments (Live Link, Watch Video, Go to Slide, More Info), then formatted the catalogs with `vp fmt` so `gt generate` stays stable. Rewrote the translation-coverage suite around v12 string-or-message-tree values: it rebuilds each source message from its stored tree and hash with sample values for `role`, `company`, `title`, and `number`, renders committed expectations with `createMessages`/`lookupSource`, and asserts key parity, non-empty values, the identity allowlist, and committed Polish versus formatted English output. Added ADR-0010, amended ADR-0006, and added **Message tree** and **Tagged translation** to the glossary. Manual smoke check on the dev server: `Accept-Language: en-US` returned `<html lang="en">` with the English switch label/flag; `Accept-Language: pl-PL` returned `<html lang="pl">`, `Content-Language: pl`, Polish skip link, and the Polish switch label/flag, with no transition/perspective markup.
- Code review on 2026-12-19 (fixed point `19bdef8`): Standards flagged native value operations and a duplicated renderer setup in the coverage test against ADR-0008, plus glossary vocabulary drift in ADR-0010. Rewrote the coverage suite with Effect `Array`/`Record`/`Option`/`String`/`Order` utilities, reused `SOURCE_LOCALIZER` for English expectations, added a reordered message-tree translation fixture, and aligned ADR-0010's title and site-language wording. Spec axis clean.
