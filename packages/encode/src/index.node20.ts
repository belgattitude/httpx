import {
  createChunkDecoder,
  createChunkEncoder,
  decodeChunks,
  encodeChunks,
} from "./base64/base64.chunks";
import { Base64Node20 } from "./base64/base64.node20";
import type {
  Base64ChunkDecoder,
  Base64ChunkDecoderOptions,
  Base64ChunkEncoder,
  Base64ChunkEncoderOptions,
  Base64ChunkSource,
  Base64DecodeOptions,
  Base64EncodeOptions,
  Base64Encoder,
} from "./base64/base64.types";

export const Base64: Base64Encoder = Base64Node20;
export type {
  Base64Alphabet,
  Base64ChunkDecoder,
  Base64ChunkDecoderOptions,
  Base64ChunkEncoder,
  Base64ChunkEncoderOptions,
  Base64ChunkSource,
  Base64DecodeOptions,
  Base64DecodeTextOptions,
  Base64EncodeOptions,
  Base64Encoder,
} from "./base64/base64.types";

export const createBase64ChunkEncoder = (
  options?: Base64ChunkEncoderOptions
): Base64ChunkEncoder => createChunkEncoder(Base64, options);

export const createBase64ChunkDecoder = (
  options?: Base64ChunkDecoderOptions
): Base64ChunkDecoder => createChunkDecoder(Base64, options);

export const base64EncodeChunks = (
  chunks: Base64ChunkSource<Uint8Array>,
  options?: Base64EncodeOptions
): Promise<string> => encodeChunks(Base64, chunks, options);

export const base64DecodeChunks = (
  chunks: Base64ChunkSource<string>,
  options?: Base64DecodeOptions
): Promise<Uint8Array<ArrayBuffer>> => decodeChunks(Base64, chunks, options);
