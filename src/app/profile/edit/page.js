
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import DashboardNavbar from "@/components/DashboardNavbar";
import Footer from "@/components/Footer";
import { apiUrl } from "@/lib/api";
import {
  ArrowLeft,
  ArrowRight,
  CircleAlert,
  CheckCircle2,
  ImagePlus,
  LoaderCircle,
  MapPin,
  Save,
  Sparkles,
  UserRound,
} from "lucide-react";

const emptyForm = {
  name: "",
  address_line1: "",
  address_line2: "",
  city: "",
  state: "",
  postal_code: "",
  country: "",
};

const LocationPicker = dynamic(
  () => import("@/components/LocationPicker"),
  { ssr: false }
);

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-100";

export default function EditProfilePage() {
  const router = useRouter();

  const [form, setForm] = useState(emptyForm);
  const [photoPreview, setPhotoPreview] = useState("");
  const [photoFile, setPhotoFile] = useState(null);
  const [photoError, setPhotoError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [removingPhoto, setRemovingPhoto] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState(null);

  useEffect(() => {
    const loadProfile = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        setError("Please log in to edit your profile.");
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(
          apiUrl("/api/profile"),
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load your profile."
          );
        }

        const profile = data.profile || {};

        setForm({
          ...emptyForm,
          name: profile.name || "",
          address_line1: profile.address_line1 || "",
          address_line2: profile.address_line2 || "",
          city: profile.city || "",
          state: profile.state || "",
          postal_code: profile.postal_code || "",
          country: profile.country || "",
        });

        if (
          profile.latitude != null &&
          profile.longitude != null &&
          Number.isFinite(Number(profile.latitude)) &&
          Number.isFinite(Number(profile.longitude))
        ) {
          setSelectedLocation({
            latitude: Number(profile.latitude),
            longitude: Number(profile.longitude),
            fullAddress: profile.address_line1 || "",
          });
        }

        setPhotoPreview(profile.profile_picture_url || "");
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  useEffect(() => {
    if (!photoPreview.startsWith("blob:")) return;

    return () => URL.revokeObjectURL(photoPreview);
  }, [photoPreview]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleLocationSelect = (location) => {
    if (
      !location ||
      !Number.isFinite(Number(location.latitude)) ||
      !Number.isFinite(Number(location.longitude))
    ) {
      setError("Please select a valid location.");
      return;
    }

    setSelectedLocation({
      latitude: Number(location.latitude),
      longitude: Number(location.longitude),
      fullAddress: location.fullAddress || "",
    });

    setForm((current) => ({
      ...current,
      address_line1:
        location.area ||
        location.fullAddress ||
        "",
      address_line2: "",
      city: location.city || "",
      state: location.state || "",
      postal_code: location.postalCode || "",
      country: location.country || "",
    }));

    setError("");
  };

  const handlePhotoSelect = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setPhotoError("");

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setPhotoError("Choose a JPG, PNG, or WebP image.");
      event.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setPhotoError("Image must be 2 MB or smaller.");
      event.target.value = "";
      return;
    }

    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleRemovePhoto = async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      setPhotoError("Please log in again.");
      return;
    }

    setRemovingPhoto(true);
    setPhotoError("");

    try {
      const response = await fetch(
        apiUrl("/api/profile/photo"),
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Could not remove profile picture."
        );
      }

      setPhotoFile(null);
      setPhotoPreview("");
      router.push("/profile");
    } catch (err) {
      setPhotoError(err.message);
    } finally {
      setRemovingPhoto(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError("");
    setPhotoError("");

    let uploadingPhoto = false;

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Please log in again.");
      }

      const profileResponse = await fetch(
        apiUrl("/api/profile"),
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            ...form,
            latitude: selectedLocation?.latitude ?? null,
            longitude: selectedLocation?.longitude ?? null,
          }),
        }
      );

      const profileData = await profileResponse.json();

      if (!profileResponse.ok) {
        throw new Error(
          profileData.message ||
            "Unable to save profile details."
        );
      }

      if (photoFile) {
        uploadingPhoto = true;

        const signatureResponse = await fetch(
          apiUrl("/api/profile/photo/signature"),
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const signatureData = await signatureResponse.json();

        if (!signatureResponse.ok) {
          throw new Error(
            signatureData.message ||
              "Unable to prepare photo upload."
          );
        }

        const uploadForm = new FormData();

        uploadForm.append("file", photoFile);
        uploadForm.append("api_key", signatureData.apiKey);
        uploadForm.append(
          "timestamp",
          String(signatureData.timestamp)
        );
        uploadForm.append(
          "signature",
          signatureData.signature
        );
        uploadForm.append("folder", signatureData.folder);
        uploadForm.append(
          "public_id",
          signatureData.publicId
        );
        uploadForm.append(
          "overwrite",
          String(signatureData.overwrite)
        );

        const cloudinaryResponse = await fetch(
          `https://api.cloudinary.com/v1_1/${signatureData.cloudName}/image/upload`,
          {
            method: "POST",
            body: uploadForm,
          }
        );

        const cloudinaryData = await cloudinaryResponse.json();

        if (
          !cloudinaryResponse.ok ||
          !cloudinaryData.secure_url
        ) {
          throw new Error(
            cloudinaryData.error?.message ||
              "Photo upload failed."
          );
        }

        const savePhotoResponse = await fetch(
          apiUrl("/api/profile/photo"),
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              secureUrl: cloudinaryData.secure_url,
            }),
          }
        );

        const savePhotoData = await savePhotoResponse.json();

        if (!savePhotoResponse.ok) {
          throw new Error(
            savePhotoData.message ||
              "Photo uploaded, but its URL could not be saved."
          );
        }
      }

      router.push("/profile");
    } catch (err) {
      if (uploadingPhoto) {
        setPhotoError(err.message);
      } else {
        setError(err.message);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <DashboardNavbar />
      <main className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-violet-50/60 text-slate-900">
        <section className="relative overflow-hidden bg-gradient-to-br from-violet-950 via-indigo-900 to-blue-900 text-white">
          <div className="pointer-events-none absolute -right-20 -top-32 h-96 w-96 rounded-full border-[48px] border-white/[0.06]" />
          <div className="pointer-events-none absolute -bottom-48 left-1/3 h-96 w-96 rounded-full bg-violet-500/20 blur-3xl" />

          <div className="relative mx-auto max-w-7xl px-5 pb-16 pt-8 md:px-8 md:pb-20">
            <Link
              href="/profile"
              className="inline-flex items-center gap-2 text-sm font-medium text-violet-100 transition hover:text-white"
            >
              <ArrowLeft size={16} />
              Back to profile
            </Link>

            <div className="mt-9 flex flex-col justify-between gap-8 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-violet-100 backdrop-blur">
                  <Sparkles size={15} />
                  Account settings
                </span>
                <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
                  Edit your profile
                </h1>
                <p className="mt-3 max-w-xl text-sm leading-7 text-indigo-100 md:text-base">
                  Keep your personal details current so your LearnNest account
                  is always up to date.
                </p>
              </div>

              <div className="flex max-w-sm items-start gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-violet-100">
                  <CheckCircle2 size={20} />
                </div>
                <div>
                  <p className="text-sm font-semibold">Your details are secure</p>
                  <p className="mt-1 text-xs leading-5 text-indigo-100">
                    Changes appear on your profile after you save.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-6xl px-5 pb-16 md:px-8 md:pb-20">
          {loading ? (
            <div className="grid gap-6 py-10 md:grid-cols-2">
              {[0, 1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-52 animate-pulse rounded-3xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
                  <div className="mb-6 flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
                      <ImagePlus size={20} />
                    </div>
                    <div>
                      <h2 className="font-bold text-slate-900">
                        Profile photo
                      </h2>
                      <p className="mt-1 text-sm text-slate-500">
                        JPG, PNG, or WebP · up to 2 MB
                      </p>
                    </div>
                  </div>

                  {photoError && (
                    <p
                      role="alert"
                      className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
                    >
                      {photoError}
                    </p>
                  )}

                  <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
                    {photoPreview ? (
                      <img
                        src={photoPreview}
                        alt="Profile preview"
                        className="h-24 w-24 rounded-3xl border-4 border-white object-cover shadow-lg ring-1 ring-slate-200"
                      />
                    ) : (
                      <div className="flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-violet-500 to-indigo-500 text-white shadow-lg">
                        <UserRound size={32} />
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-800">
                        <ImagePlus size={16} />
                        Choose photo
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handlePhotoSelect}
                          className="sr-only"
                        />
                      </label>
                      {photoPreview && (
                        <button
                          type="button"
                          onClick={handleRemovePhoto}
                          disabled={removingPhoto || saving}
                          className="inline-flex items-center rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {removingPhoto ? "Removing..." : "Remove"}
                        </button>
                      )}
                    </div>
                  </div>
                </section>

                <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
                  <div className="mb-6 flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700">
                      <UserRound size={20} />
                    </div>
                    <div>
                      <h2 className="font-bold text-slate-900">
                        Personal information
                      </h2>
                      <p className="mt-1 text-sm text-slate-500">
                        The name displayed on your account.
                      </p>
                    </div>
                  </div>

                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-slate-700">
                      Full name
                    </span>
                    <input
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      placeholder="Enter your full name"
                      required
                      maxLength={100}
                      className={inputClass}
                    />
                  </label>
                  <p className="mt-3 text-xs leading-5 text-slate-400">
                    Use the name you’d like other LearnNest pages to show.
                  </p>
                </section>
              </div>

              <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                <div className="mb-6 flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
                    <MapPin size={20} />
                  </div>
                  <div>
                    <h2 className="font-bold text-slate-900">Address</h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Add or update your saved address.
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block sm:col-span-2">
                    <span className="mb-2 block text-sm font-semibold text-slate-700">
                      Address line 1
                    </span>
                    <input
                      name="address_line1"
                      value={form.address_line1}
                      onChange={handleChange}
                      placeholder="House number and street"
                      className={inputClass}
                    />
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="mb-2 block text-sm font-semibold text-slate-700">
                      Address line 2{" "}
                      <span className="font-normal text-slate-400">
                        (optional)
                      </span>
                    </span>
                    <input
                      name="address_line2"
                      value={form.address_line2}
                      onChange={handleChange}
                      placeholder="Apartment, suite, building, etc."
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-slate-700">
                      City
                    </span>
                    <input
                      name="city"
                      value={form.city}
                      onChange={handleChange}
                      placeholder="Your city"
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-slate-700">
                      State / Province
                    </span>
                    <input
                      name="state"
                      value={form.state}
                      onChange={handleChange}
                      placeholder="Your state"
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-slate-700">
                      Postal code
                    </span>
                    <input
                      name="postal_code"
                      value={form.postal_code}
                      onChange={handleChange}
                      placeholder="Postal code"
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-sm font-semibold text-slate-700">
                      Country
                    </span>
                    <input
                      name="country"
                      value={form.country}
                      onChange={handleChange}
                      placeholder="Your country"
                      className={inputClass}
                    />
                  </label>
                </div>
              </section>

              <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                <div className="p-6 sm:p-8">
                  <div className="mb-6 flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                      <MapPin size={20} />
                    </div>
                    <div>
                      <h2 className="font-bold text-slate-900">
                        Pin your location
                      </h2>
                      <p className="mt-1 text-sm text-slate-500">
                        Move the map and place your location under the center
                        pin.
                      </p>
                    </div>
                  </div>

                  <LocationPicker onLocationSelect={handleLocationSelect} />

                  {selectedLocation && (
                    <div className="mt-4 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                      <CheckCircle2
                        size={18}
                        className="mt-0.5 shrink-0 text-emerald-700"
                      />
                      <div>
                        <p className="text-sm font-semibold text-emerald-800">
                          Location selected
                        </p>
                        <p className="mt-1 text-xs text-emerald-700">
                          {selectedLocation.latitude},{" "}
                          {selectedLocation.longitude}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </section>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
                >
                  <CircleAlert size={18} className="mt-0.5 shrink-0" />
                  {error}
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <Link
                  href="/profile"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <ArrowLeft size={16} />
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={saving || loading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-700 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-violet-200 transition hover:-translate-y-0.5 hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <LoaderCircle size={17} className="animate-spin" />
                  ) : (
                    <Save size={17} />
                  )}
                  {saving ? "Saving changes..." : "Save changes"}
                  {!saving && <ArrowRight size={16} />}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
