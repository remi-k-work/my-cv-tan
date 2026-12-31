// DOM marker shared by the overview slider's parallax hook and the screenshot layer it tweens
export const PARALLAX_LAYER_ATTRIBUTE = "data-parallax-layer";

// Maximum counter-translation of the screenshot layer, as a percentage of the layer's own width
// The layer's painted overhang and the rail's clip determine how much of this travel stays in view
export const PARALLAX_MAX_OFFSET_PERCENT = 32;
