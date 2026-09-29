"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "Login gagal");
        return;
      }

      alert(`Login berhasil! Selamat datang ${data.user.name}`);

      if (data.user.role === "ADMIN") {
        router.push("/admin");
      } else if (data.user.role === "GURU") {
        router.push("/guru");
      } else if (data.user.role === "MURID") {
        router.push("/murid");
      } else if (data.user.role === "WAKAKURI") {
        router.push("/wakakuri");
      } else if (data.user.role === "KEPSEK") {
        router.push("/kepsek");
      }
    } catch (error) {
      console.error(error);
      alert("Terjadi kesalahan saat login");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-white flex items-center justify-center p-6">
      <div className="w-full max-w-6xl min-h-[650px] flex overflow-hidden">

        {/* BAGIAN KIRI */}
        <div className="w-1/2 bg-[#faf7f7] flex flex-col items-center justify-center p-10">

          {/* BAGIAN KIRI */}
<div className="w-1/2 bg-[#faf7f7] flex flex-col items-center justify-center p-10">

  <div className="w-full max-w-md h-[650px] flex items-center justify-center">
    <img
      src="/edulearn.png"
      alt="Ilustrasi EduLearn"
      className="w-full h-full object-contain"
    />
  </div>

</div>


        </div>

        {/* BAGIAN KANAN */}
        <div className="w-1/2 flex items-center justify-center p-10">

          <div className="w-full max-w-md bg-[#8796f2] p-10">

            <h2 className="text-2xl font-bold text-black">
              Login
            </h2>

            <p className="text-sm text-black mt-1 mb-8">
              Masuk untuk melanjutkan
            </p>

            <form onSubmit={handleLogin} className="space-y-6">

              {/* USERNAME / EMAIL */}
              <div>
                <label className="block text-sm text-black mb-2">
                  Username
                </label>

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Masukkan username"
                  className="w-full bg-[#c58be3] border-none px-4 py-3 outline-none text-black placeholder:text-gray-700"
                  required
                />
              </div>

              {/* PASSWORD */}
              <div>
                <label className="block text-sm text-black mb-2">
                  Password
                </label>

                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full bg-[#c58be3] border-none px-4 py-3 outline-none text-black placeholder:text-gray-700"
                  required
                />
              </div>

              {/* BUTTON */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#3c2ff0] text-white py-3 mt-2 hover:bg-[#3024d8] transition"
              >
                {loading ? "Loading..." : "Login"}
              </button>

            </form>

          </div>

        </div>

      </div>
    </main>
  );
}