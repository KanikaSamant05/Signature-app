// src/hooks/useSignatureRequest.js
import { useState, useCallback } from "react";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

let idCounter = 0;
const makeId = () => `receiver_${++idCounter}_${Date.now()}`;

export const makeReceiver = () => ({
  id: makeId(),
  name: "",
  email: "",
  role: "Signer",
  password: "",          // password signer must enter before signing
  emailError: null,
});

const DEFAULT_SETTINGS = {
  changeExpiry: false,
  expiryDays: 15,
  multipleRequests: false,
  emailNotifications: true,
};

export function useSignatureRequest() {
  // Start with ONE receiver only
  const [receivers, setReceivers] = useState([makeReceiver()]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const addReceiver = useCallback(() => {
    setReceivers((prev) => [...prev, makeReceiver()]);
  }, []);

  const removeReceiver = useCallback((id) => {
    setReceivers((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const updateReceiver = useCallback((id, field, value) => {
    setReceivers((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const updated = { ...r, [field]: value };
        if (field === "email") updated.emailError = null;
        return updated;
      })
    );
  }, []);

  const updateSetting = useCallback((key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }, []);

  const validate = () => {
    let valid = true;
    setReceivers((prev) =>
      prev.map((r) => {
        let emailError = null;
        if (!r.email) {
          emailError = "Required";
          valid = false;
        } else if (!EMAIL_REGEX.test(r.email)) {
          emailError = "Invalid email";
          valid = false;
        }
        return { ...r, emailError };
      })
    );
    return valid;
  };

  return {
    receivers,
    settings,
    isSubmitting,
    setIsSubmitting,
    submitError,
    setSubmitError,
    submitSuccess,
    setSubmitSuccess,
    addReceiver,
    removeReceiver,
    updateReceiver,
    updateSetting,
    validate,
  };
}