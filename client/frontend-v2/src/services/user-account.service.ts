import { apiClient } from "@/lib/api/client";
import { UsersResponseDto } from "@/types/users";

export const userAccountService = {
  /**
   * Get the authenticated user's account information
   * @returns Complete user account data
   */
  getAccount: async (): Promise<UsersResponseDto> => {
    const { data } = await apiClient.get<UsersResponseDto>("/users/account");
    return data;
  },

  /**
   * Update the authenticated user's account image
   * @param file - The image file to upload
   * @returns Upload result with image URL and metadata
   */
  updateAccountImage: async (file: File): Promise<{
    message: string;
    imageUrl: string;
    imageData: {
      publicId: string;
      format: string;
      width: number;
      height: number;
      bytes: number;
    };
  }> => {
    const formData = new FormData();
    formData.append("file", file);

    const { data } = await apiClient.patch("/users/account-image", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return data;
  },
};
