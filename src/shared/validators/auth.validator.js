import { z } from "zod";

export const registerSchema = z.object({
  userName: z
    .coerce.string({ required_error: "Name is required" })
    .min(3, "Name must be at least 3 characters long"),

  userEmail: z
    .coerce.string({ required_error: "Email is required" })
    .email("Invalid email format"),

  userPassword: z
    .coerce.string({ required_error: "Password is required" })
    .min(6, "Password must be at least 6 characters long"),

  // userRole: z
  //   .coerce.string()
  //   .optional()
  //   .refine((val) => !val || ["admin", "user"].includes(val), {
  //     message: "Invalid user role",
  //   }),

  userAddress: z.coerce.string().optional(),
});


export const loginSchema = z.object({
  userEmail: z.string({
      required_error: "Email is required"
  }).email("Invalid email"),

  userPassword: z.string({
      required_error: "Password is required"
  }).min(6, "Password must be at least 6 characters"),
});


export const resetPasswordSchema = z.object({
    userPassword: z
        .string({ required_error: "Password is required" })
        .min(6, "Password must be at least 6 characters long"),
});
