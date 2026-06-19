export interface UserDto {
  id: string;
  email: string;
  name?: string;
  picture?: string;
}

export interface AuthResponse {
  token: string;
  user: UserDto;
}

export interface TailoredApplicationResponse {
  id: string;
  jobDescription: string;
  originalCvFileName: string;
  tailoredCvText: string;
  coverLetterText: string;
  createdAt: string;
}

export interface TailorCvRequest {
  job: string;
  language?: string;
}
