const mergePDFMountPath = '/convert-and-merge-documents-to-pdf/react';

/** Lets one build run both under its public path and at the root of a host. */
export function getPublicBasePath(pathname = window.location.pathname): string {
  return pathname === mergePDFMountPath || pathname.startsWith(`${mergePDFMountPath}/`)
    ? mergePDFMountPath
    : '/';
}
