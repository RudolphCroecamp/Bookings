
import { useEffect, useRef, useState } from "react";

const APP_ID = "1557653212934107";
const CONFIG_ID = "1464181292590848";

export default function WhatsAppSignup({ onSignupComplete }) {
    const [sdkReady, setSdkReady] = useState(false);
    const [status, setStatus] = useState("Waiting for Meta...");
    const [error, setError] = useState("");

    const authCodeRef = useRef(null);
    const signupInfoRef = useRef(null);
    const completedRef = useRef(false);

    useEffect(() => {
        let mounted = true;

        window.fbAsyncInit = function () {
            window.FB.init({
                appId: APP_ID,
                cookie: true,
                xfbml: false,
                version: "v26.0"
            });

            if (mounted) {
                setSdkReady(true);
                setStatus("Ready to connect WhatsApp.");
            }
        };

        if (!document.getElementById("facebook-jssdk")) {
            const script = document.createElement("script");
            script.id = "facebook-jssdk";
            script.src = "https://connect.facebook.net/en_US/sdk.js";
            script.async = true;
            script.defer = true;
            document.body.appendChild(script);
        } else if (window.FB) {
            window.fbAsyncInit();
        }

        const handleMessage = (event) => {
            const hostname = new URL(event.origin).hostname;

            if (
                hostname !== "facebook.com" &&
                !hostname.endsWith(".facebook.com")
            ) {
                return;
            }

            try {
                const data =
                    typeof event.data === "string"
                        ? JSON.parse(event.data)
                        : event.data;

                if (data?.type !== "WA_EMBEDDED_SIGNUP") return;

                console.log("RAW META EVENT:", data);
                console.log("META EVENT DATA:", data.data);

                if (
                    data.event === "FINISH" ||
                    data.event === "FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING"
                ) {
                    signupInfoRef.current = {
                        wabaId: data.data?.waba_id,
                        phoneNumberId: data.data?.phone_number_id,
                        businessId: data.data?.business_id,
                        event: data.event
                    };

                    console.log("EXTRACTED SIGNUP INFO:", signupInfoRef.current);

                    setStatus("WhatsApp signup completed. Processing...");
                    completeSignup();
                } else if (data.event === "CANCEL") {
                    console.log("META SIGNUP CANCELLED:", data);
                    setStatus("Signup cancelled.");
                } else if (data.event === "ERROR") {
                    console.error("META SIGNUP ERROR:", data);
                    setError(data.data?.error_message || "Meta reported an error.");
                    setStatus("Signup failed.");
                }
            } catch (error) {
                console.error("Could not parse Meta signup event:", error);
            }
        };

        function completeSignup() {
            if (
                completedRef.current ||
                !authCodeRef.current ||
                !signupInfoRef.current
            ) {
                return;
            }

            completedRef.current = true;

            onSignupComplete?.({
                code: authCodeRef.current,
                ...signupInfoRef.current
            });

            setStatus("Signup details received.");
        }

        window.addEventListener("message", handleMessage);

        return () => {
            mounted = false;
            window.removeEventListener("message", handleMessage);
        };
    }, [onSignupComplete]);

    const connectWhatsApp = () => {
        setError("");
        setStatus("Opening Meta signup...");

        authCodeRef.current = null;
        signupInfoRef.current = null;
        completedRef.current = false;

        if (!window.FB) {
            setError("Facebook SDK is not ready. Please try again.");
            return;
        }

        window.FB.login(
            (response) => {
                const code = response?.authResponse?.code;

                if (!code) {
                    setStatus("Signup was cancelled or not completed.");
                    return;
                }

                authCodeRef.current = code;
                setStatus("Authorization received. Waiting for WhatsApp details...");

                // The message event may arrive before or after this callback.
                if (signupInfoRef.current) {
                    completedRef.current = true;

                    onSignupComplete?.({
                        code,
                        ...signupInfoRef.current
                    });

                    setStatus("Signup details received.");
                }
            },
            {
                config_id: CONFIG_ID,
                response_type: "code",
                override_default_response_type: true,
                auth_type: "rerequest",
                extras: {
                    featureType: "whatsapp_business_app_onboarding"
                }
            }
        );
    };

    return (
        <div className="card shadow-sm p-4">
            <h5 className="mb-2">Connect WhatsApp</h5>

            <p className="text-muted">
                Connect your WhatsApp Business account to Bookly.
                You can use an eligible existing WhatsApp Business number
                or connect a new number.
            </p>

            <button
                type="button"
                className="btn btn-success"
                onClick={connectWhatsApp}
                disabled={!sdkReady}
            >
                {sdkReady ? "Connect WhatsApp" : "Loading Meta..."}
            </button>

            <small className="text-muted mt-3">
                {status}
            </small>

            {error && (
                <div className="alert alert-danger mt-3 mb-0">
                    {error}
                </div>
            )}
        </div>
    );
}
