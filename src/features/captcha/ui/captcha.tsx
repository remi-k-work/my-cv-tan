// react
import { useState } from "react";

// services, features, and other libraries
import { cn } from "@/lib/utils";
import { useGT } from "gt-tanstack-start";

// components
import { Button } from "@base-ui/react";

// assets
import ArrowPathIcon from "@heroicons/react/24/solid/ArrowPathIcon";

// constants
import { CAPTCHA_HEIGHT, CAPTCHA_WIDTH } from "@/features/captcha/domain/constants";

// The glyph's two class sets are static per refresh state, so they are merged once at module
// scope instead of re-running tailwind-merge on every refresh click
const REFRESH_GLYPH_CLASSES = cn("inline-flex size-9");
const REFRESH_GLYPH_SPINNING_CLASSES = cn(REFRESH_GLYPH_CLASSES, "animate-spin-once");

export function Captcha() {
  const t = useGT();
  const [nonce, setNonce] = useState(0);
  const captchaSrc = `/api/captcha?r=${nonce}`;

  return (
    <div className="flex items-center justify-center gap-3">
      <img className="rounded" src={captchaSrc} width={CAPTCHA_WIDTH} height={CAPTCHA_HEIGHT} alt={t`Captcha`} />
      <Button className="button" aria-label={t`Refresh CAPTCHA`} onClick={() => setNonce((current) => current + 1)}>
        {/* The key remount replays the one-shot spin on every refresh click; the class is gated to
            nonce > 0 so the glyph does not also spin once on the page's initial render */}
        <span key={nonce} className={nonce > 0 ? REFRESH_GLYPH_SPINNING_CLASSES : REFRESH_GLYPH_CLASSES} aria-hidden="true">
          <ArrowPathIcon className="size-9" />
        </span>
      </Button>
    </div>
  );
}
