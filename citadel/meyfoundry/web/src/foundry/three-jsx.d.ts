// @react-three/fiber augments the JSX namespaces of the @types/react copy
// its peer resolution binds to, but this program carries two @types/react
// copies (19.3.0 here, 19.3.4 via the kit), so the built-in augmentation
// never reaches this app's JSX intrinsics (143x TS2339 on mesh/group/
// primitive/...). Re-augmenting from inside the app binds our own copy.
import type { ThreeElements } from "@react-three/fiber";

declare module "react" {
  namespace JSX {
    interface IntrinsicElements extends ThreeElements {}
  }
}

declare module "react/jsx-runtime" {
  namespace JSX {
    interface IntrinsicElements extends ThreeElements {}
  }
}

declare module "react/jsx-dev-runtime" {
  namespace JSX {
    interface IntrinsicElements extends ThreeElements {}
  }
}

export {};
