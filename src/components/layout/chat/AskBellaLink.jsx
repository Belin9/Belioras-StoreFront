/* Layout Component: AskBellaLink — opens Bella's chat with a question from any page */
import { useContentVersion } from "../../../context/ContentContext";
import { getState } from "../../../services/store/contentStore";
import { cn } from "../../../utils/cn";
import { askBella, bellaSettings } from "./bella";

/**
 * "Ask Bella" as a text button. Her name follows Dashboard › Bella, and the
 * button is gone while she is switched off there. `children` replaces the
 * wording; it is given her name.
 */
export default function AskBellaLink({ question = "", className, children }) {
  useContentVersion(); // re-read the settings when they change
  const bella = bellaSettings(getState("settings"));
  if (!bella.enabled) return null;

  return (
    <button
      type="button"
      onClick={() => askBella(question)}
      className={cn("text-gold-700 underline underline-offset-4 transition-colors hover:text-espresso", className)}
    >
      {children ? children(bella.name) : `Ask ${bella.name}`}
    </button>
  );
}
