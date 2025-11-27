import { z } from "zod";

export const updateUserSchema = z.object({
    userName: z
        .string()
        .min(3, "Name must be at least 3 characters long")
        .optional(),

    userEmail: z
        .string()
        .email("Invalid email format")
        .optional(),

    // bio: z
    //     .string()
    //     .min(5, "Bio must be at least 5 characters long")
    //     .max(500, "Bio must not exceed 500 characters")
    //     .optional(),

    profileImage: z
        .string()
        .url("Invalid profile image URL")
        .optional(),
});

