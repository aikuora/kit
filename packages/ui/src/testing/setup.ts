// What every test page loads first: the compiled styles and Aikuora's theme, as a builder without
// Tailwind imports them.
import "../styles.css";
import "../themes/aikuora/aikuora.css";

// A state a test reads must have arrived, so no color is read in the middle of a transition.
const NO_MOTION = document.createElement("style");
NO_MOTION.textContent = "*, *::before, *::after { transition: none !important; }";
document.head.append(NO_MOTION);
