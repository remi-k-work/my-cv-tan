# 02: Record the Machine-document lifecycle ownership decision

Part of the [machine-document-lifecycle spec](../spec.md).

**What to build:** Record the settled ownership of the Machine-document lifecycle in the project's decision records. Amend ADR-0005 in place, keeping its title and its family-services/no-path-registry decision while replacing the rejected shared-lifecycle-runner option with the shared `MachineDocumentLifecycle` owner, updating its consequences, and removing the note that lifecycle reconciliation remains out of scope. Update ADR-0003's service enumeration to include the lifecycle service. Leave `GLOSSARY.md` unchanged and create no new ADR.

**Blocked by:** 01 (Give Machine documents one lifecycle owner)

**Status:** implemented

- [x] ADR-0005 is amended in place, keeping its title and family-services/no-path-registry decision while recording the shared Machine-document lifecycle owner.
- [x] ADR-0005's rejected shared-lifecycle-runner option is replaced, its consequences reflect the lifecycle owner and the pure-envelope/Unavailable-fallback boundaries, and the out-of-scope reconciliation note is removed.
- [x] ADR-0003's service enumeration includes `MachineDocumentLifecycle`.
- [x] `GLOSSARY.md` is unchanged and no new ADR is created.
- [x] Typecheck, lint, and the full test suite are green.

## Comments

- Implemented on 2027-01-01: amended ADR-0005 in place to record `MachineDocumentLifecycle` as the shared lifecycle owner while keeping the family-services/no-path-registry decision, updated consequences and rejected option, removed the out-of-scope reconciliation note, and added `MachineDocumentLifecycle` to ADR-0003's service enumeration. `GLOSSARY.md` and the ADR count are unchanged. Verified typecheck, lint, and the full test suite.
