// motion's animation features for the card, loaded as their own chunk (LazyMotion in app.tsx):
// the card draws its first frame without them. Layout animation (domMax) is not needed here.
export { domAnimation as default } from "motion/react";
