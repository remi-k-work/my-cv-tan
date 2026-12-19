// services, features, and other libraries
import { initializeTestCatalog } from "gt-i18n/internal";
import gtConfig from "../../gt.config.json";
import en from "../_gt/en.json";
import pl from "../_gt/pl.json";

// Every test file shares the committed dictionaries as its GT config and catalog source
initializeTestCatalog({ ...gtConfig, translations: { en, pl } });
