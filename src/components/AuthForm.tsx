import { Link } from "expo-router";
import { useState, type ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "@/hooks/useAuth";
import { useT } from "@/i18n";
import { isGoogleSignInAvailable } from "@/lib/google";
import { errorMessage } from "@/services/firestore";

import { LanguageToggle } from "./LanguageToggle";
import { Logo } from "./Logo";
import { GoogleIcon, ReadingArt } from "./svg";
import { Button } from "./ui";
import { Text } from "@/components/Text";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: { text: string; linkText: string; href: "/login" | "/register" };
}

/** Shared layout for login/register: logo, form, Google button, footer link. */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: AuthShellProps) {
  const t = useT();
  const { signInWithGoogle } = useAuth();
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleError, setGoogleError] = useState<string>();
  const showGoogle = isGoogleSignInAvailable();

  const google = async () => {
    setGoogleError(undefined);
    setGoogleBusy(true);
    try {
      await signInWithGoogle();
    } catch (e) {
      setGoogleError(errorMessage(e));
    } finally {
      setGoogleBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: "center",
            padding: 24,
          }}
        >
          <View className="w-full max-w-md self-center">
            <View className="items-end">
              <LanguageToggle compact />
            </View>
            <View className="mb-6 items-center">
              <ReadingArt size={200} />
              <View className="mt-2">
                <Logo />
              </View>
            </View>
            <Text className="text-[26px] font-extrabold tracking-tight text-gray-900">
              {title}
            </Text>
            <Text className="mb-6 mt-1 text-sm text-gray-500">{subtitle}</Text>

            {children}

            {showGoogle && (
              <>
                <View className="my-6 flex-row items-center">
                  <View className="h-px flex-1 bg-gray-200" />
                  <Text className="mx-3 text-xs text-gray-400">{t("auth.or")}</Text>
                  <View className="h-px flex-1 bg-gray-200" />
                </View>

                <Pressable
                  accessibilityRole="button"
                  onPress={google}
                  disabled={googleBusy}
                  className={`flex-row items-center justify-center rounded-2xl border border-gray-200 bg-white py-3.5 active:bg-gray-50 ${googleBusy ? "opacity-60" : ""}`}
                >
                  <GoogleIcon size={20} />
                  <Text className="ml-2 text-base font-semibold text-gray-900">
                    {googleBusy ? t("auth.googleBusy") : t("auth.google")}
                  </Text>
                </Pressable>
                {googleError && (
                  <Text className="mt-2 text-center text-xs text-red-600">
                    {googleError}
                  </Text>
                )}
              </>
            )}

            <View className="mt-8 flex-row flex-wrap justify-center">
              <Text className="text-sm text-gray-500">{footer.text} </Text>
              <Link href={footer.href} replace>
                <Text className="text-sm font-semibold text-primary-700">
                  {footer.linkText}
                </Text>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <View className="mb-4 rounded-lg bg-red-50 p-3">
      <Text className="text-sm text-red-700">{message}</Text>
    </View>
  );
}

export { Button };
