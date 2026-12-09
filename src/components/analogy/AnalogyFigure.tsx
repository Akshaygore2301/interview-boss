import "./iso/iso.css";
import "./analogy.css";

/**
 * Hosts an anatomy figure in a Lesson's Analogy section, in the light theme
 * with every --anatomy-* token mapped onto the design system.
 */
export function AnalogyFigure({ children }: { children: React.ReactNode }) {
  return (
    <div className="iso analogy-figure" data-theme="light">
      {children}
    </div>
  );
}
