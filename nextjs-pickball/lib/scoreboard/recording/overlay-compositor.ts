import type { CompositorLike } from "./session-store";

export function createOverlayCompositor(cameraStream: MediaStream): CompositorLike {
	void cameraStream;
	throw new Error("not implemented");
}
