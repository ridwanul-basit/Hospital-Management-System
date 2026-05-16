"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import Cookies from "js-cookie";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Eye, EyeOff } from "lucide-react";
import api from "@/lib/api";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";

const loginSchema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(3, "Password is required"),
});

const slideVariants = {
  initial: { opacity: 0, x: 40 },
  animate: { opacity: 1, x: 0, transition: { duration: 0.4, ease: "easeOut" as const } },
  exit: { opacity: 0, x: -30, transition: { duration: 0.25, ease: "easeIn" as const } },
};

const PasswordInput = ({ field, placeholder, show, onToggle }: any) => (
  <div className="relative">
    <Input
      type={show ? "text" : "password"}
      placeholder={placeholder}
      {...field}
      className="bg-[#f4faff] border-none rounded-xl h-12 pr-12 pl-4 shadow-sm focus-visible:ring-1 focus-visible:ring-primary"
    />
    <button
      type="button"
      onClick={onToggle}
      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-primary transition-colors cursor-pointer"
    >
      {show ? <Eye size={18} /> : <EyeOff size={18} />}
    </button>
  </div>
);

export default function LoginPage() {
  const router = useRouter();

  // mode: 'login' | 'otp'
  const [mode, setMode] = useState<"login" | "otp">("login");
  const [loading, setLoading] = useState(false);
  const [otpEmail, setOtpEmail] = useState<string | null>(null);
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  const loginForm = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const isOverlayRight = mode !== "login";
  const showRightPanel = mode === "login";
  const showLeftPanel = !showRightPanel;

  const handleLoginSubmit = async (values: any) => {
    setLoading(true);
    try {
      const response = await api.post("/auth/login", values);
      const { access_token, user } = response.data;
      
      Cookies.set("jwt_token", access_token, { expires: 1 });
      // Store user info/permissions in localStorage for now (will move to Redux later)
      localStorage.setItem("user", JSON.stringify(user));
      
      toast.success("Login successful!");
      router.push("/dashboard");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = (value: string) => {
    if (value.length === 6) {
      setLoading(true);
      setTimeout(() => {
        setLoading(false);
        Cookies.set("jwt_token", "fake_token", { expires: 1 });
        router.push("/dashboard");
      }, 1000);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
      <div className="relative w-full max-w-[900px] md:h-[550px] bg-white rounded-[30px] md:rounded-[40px] shadow-2xl overflow-hidden flex flex-col md:flex-row">
        
        {/* Mobile Banner */}
        <div className="md:hidden bg-primary text-white text-center px-6 py-8 rounded-b-[40px]">
          <h2 className="text-2xl font-bold drop-shadow-sm">
            Welcome to <br /> Hospital System
          </h2>
        </div>

        {/* Animated Overlay (Desktop) */}
        <motion.div
          className="hidden md:flex absolute top-0 bottom-0 w-1/2 bg-primary z-20 flex-col items-center justify-center text-white px-10 text-center"
          initial={false}
          animate={{ x: isOverlayRight ? "100%" : "0%" }}
          transition={{ duration: 0.6, ease: "easeInOut" }}
          style={{
            borderTopLeftRadius: isOverlayRight ? "150px" : "40px",
            borderBottomLeftRadius: isOverlayRight ? "150px" : "40px",
            borderTopRightRadius: isOverlayRight ? "40px" : "150px",
            borderBottomRightRadius: isOverlayRight ? "40px" : "150px",
          }}
        >
          <h2 className="text-4xl font-bold mb-4 drop-shadow-sm">
            Welcome to <br /> Hospital System
          </h2>
        </motion.div>

        {/* Right Panel: Login */}
        <div className={`w-full md:w-1/2 flex items-center justify-center px-6 py-10 md:p-12 z-10 bg-white order-2 ${showRightPanel ? "" : "hidden md:flex"}`}>
          <AnimatePresence mode="wait">
            {mode === "login" && (
              <motion.div
                key="login-form"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-[320px] flex flex-col items-center"
              >
                <div className="mb-6 font-bold text-2xl text-primary">HMS Logo</div>

                <Form {...loginForm}>
                  <form onSubmit={loginForm.handleSubmit(handleLoginSubmit)} className="w-full space-y-4">
                    <FormField
                      control={loginForm.control}
                      name="email"
                      render={({ field }: any) => (
                        <FormItem>
                          <FormControl>
                            <Input
                              type="email"
                              placeholder="Enter Your Email"
                              {...field}
                              className="bg-[#f4faff] border-none rounded-xl h-12 px-4 shadow-sm"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={loginForm.control}
                      name="password"
                      render={({ field }: any) => (
                        <FormItem>
                          <FormControl>
                            <PasswordInput
                              field={field}
                              placeholder="Password"
                              show={showLoginPassword}
                              onToggle={() => setShowLoginPassword((v) => !v)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button type="submit" disabled={loading} className="w-full bg-primary text-white rounded-xl h-12 font-semibold">
                      {loading ? "Logging in..." : "Login"}
                    </Button>
                  </form>
                </Form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Left Panel: OTP */}
        <div className={`w-full md:w-1/2 flex items-center justify-center px-6 py-10 md:p-12 z-10 bg-white order-1 ${showLeftPanel ? "" : "hidden md:flex"}`}>
          <AnimatePresence mode="wait">
            {mode === "otp" && (
              <motion.div
                key="otp-form"
                variants={slideVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                className="w-full max-w-[320px] flex flex-col items-center text-center"
              >
                <div className="mb-6 font-bold text-2xl text-primary">HMS Logo</div>
                <h1 className="text-2xl font-bold mb-2">Verification</h1>
                <p className="text-sm text-gray-500 mb-6">Enter the 6-digit code sent to your email.</p>

                <InputOTP maxLength={6} onChange={handleOtpSubmit} disabled={loading}>
                  <InputOTPGroup>
                    <InputOTPSlot index={0} />
                    <InputOTPSlot index={1} />
                    <InputOTPSlot index={2} />
                    <InputOTPSlot index={3} />
                    <InputOTPSlot index={4} />
                    <InputOTPSlot index={5} />
                  </InputOTPGroup>
                </InputOTP>

                <button
                  type="button"
                  onClick={() => setMode("login")}
                  className="mt-6 text-primary text-sm font-medium hover:underline cursor-pointer"
                >
                  ← Back to Login
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
