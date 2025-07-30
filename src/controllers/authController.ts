import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import User from "../models/User";
import { generateToken } from "../utils/jwt";
import { AuthenticatedRequest } from "../middleware/auth";

export const signup = async (req: Request, res: Response) => {
  const { username, email, password } = req.body;
  try {
    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
      return res.status(400).json({ success: false, message: "User already exists" });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ username, email, password: hashedPassword });
    const token = generateToken({ id: String(user._id), username: user.username, email: user.email });
    res.status(201).json({ success: true, token });
  } catch {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ success: false, message: "Invalid credentials" });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: "Invalid credentials" });
    }
    const token = generateToken({ id: (user._id as any).toString(), username: user.username, email: user.email });
    res.json({ success: true, token });
  } catch {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// Protected route to get all users

export const getAllUsers = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const users = await User.find({}, { password: 0 }); // Exclude password field
    res.json({ 
      success: true, 
      message: `Welcome ${req.user?.username}! Here are all users:`,
      users: users,
      requestedBy: req.user
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// Protected route to update a user by ID
export const updateUser = async (req: AuthenticatedRequest, res: Response) => {
  const { userId } = req.params;
  const { username, email } = req.body;
  
  try {
    // Check if user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    // Check if new email/username already exists (excluding current user)
    if (email || username) {
      const existingUser = await User.findOne({ 
        $and: [
          { _id: { $ne: userId } }, // Exclude current user
          { $or: [
            ...(email ? [{ email }] : []),
            ...(username ? [{ username }] : [])
          ]}
        ]
      });
      
      if (existingUser) {
        return res.status(400).json({ 
          success: false, 
          message: "Email or username already exists" 
        });
      }
    }

    // Update user
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { 
        ...(username && { username }),
        ...(email && { email })
      },
      { new: true, select: { password: 0 } } // Return updated user without password
    );

    res.json({ 
      success: true, 
      message: `User updated successfully by ${req.user?.username}`,
      user: updatedUser,
      updatedBy: req.user
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};