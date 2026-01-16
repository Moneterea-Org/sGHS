import api from "@/lib/axios";
import { UsersResponseDto } from "@/types/users";

export const userAccountService = {
  /**
   * Get the authenticated user's account information
   * @returns Complete user account data
   */
  getAccount: async (): Promise<UsersResponseDto> => {
    const { data } = await api.get<UsersResponseDto>("/users/account");
    return data;
  },
};
