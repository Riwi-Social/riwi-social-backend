export interface PresignedUrlResponseDto {
  uploadUrl: string;
  method: 'PUT';
  key: string;
  optimizedKey: string;
  optimizedUrl: string | null;
  expiresIn: number;
  maxFileSizeBytes: number;
}
