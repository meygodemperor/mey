export async function uploadImage(file: File): Promise<string> {
  return `/assets/${file.name}`;
}
