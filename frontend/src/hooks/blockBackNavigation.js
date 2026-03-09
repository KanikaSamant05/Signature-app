import { useEffect } from "react";

function useBlockBackNavigation(shouldBlock, message = "Are you sure you want to leave? Your changes may not be saved.") {

  useEffect(() => {
    if (!shouldBlock) return;

    window.history.pushState(null, "", window.location.href);

    const handlePopState = () => {
      window.history.pushState(null, "", window.location.href);
      const confirmed = window.confirm(message);
      if (confirmed) {
        window.removeEventListener("popstate", handlePopState);
        window.history.back();
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [shouldBlock, message]);

  // ── Block page refresh / tab close ──
  useEffect(() => {
    if (!shouldBlock) return;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = message;
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [shouldBlock, message]);
}

export default useBlockBackNavigation;