import { account } from "@/config/appWrite";
import { useEffect, useState } from "react";

export const useUser = () => {
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    const getCurrentUser = async () => {
      try {
        const user = await account.get();
        setCurrentUser(user);
      } catch (error: any) {
        return null;
      }
    };
    getCurrentUser();
  }, []);
  return { currentUser, setCurrentUser };
};
