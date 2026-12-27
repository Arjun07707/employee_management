import { apiFetch } from "@/lib/api-client";
import type { Employee } from "@/shared/types/employee";

export function uploadOwnProfilePicture(file: File): Promise<Employee> {
  const formData = new FormData();
  formData.append("file", file);

  return apiFetch<Employee>("/api/me/profile-picture", {
    method: "POST",
    body: formData,
  });
}

export function removeOwnProfilePicture(): Promise<Employee> {
  return apiFetch<Employee>("/api/me/profile-picture", {
    method: "DELETE",
  });
}
