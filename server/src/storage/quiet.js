export async function storeQuietly(promise) {
  try {
    await promise;
    return true;
  } catch {
    return false;
  }
}
