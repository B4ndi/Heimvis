import AsyncStorage from '@react-native-async-storage/async-storage';
import { AESEncryptionKey, aesDecryptAsync } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

import { secureSessionStorage } from '../secureStorage';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  removeItem: jest.fn(),
}));
jest.mock('expo-secure-store', () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 6,
  getItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));
jest.mock('expo-crypto', () => ({
  AESEncryptionKey: { import: jest.fn() },
  AESSealedData: { fromCombined: jest.fn() },
  aesDecryptAsync: jest.fn(),
}));

describe('native session storage', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.mocked(AsyncStorage.getItem).mockResolvedValue('ciphertext');
  });

  it('preserves a session when the Keychain read fails and reads it after unlock', async () => {
    const locked = new Error('User interaction is not allowed.');
    jest.mocked(SecureStore.getItemAsync).mockRejectedValueOnce(locked).mockResolvedValueOnce('key');
    jest.mocked(aesDecryptAsync).mockResolvedValueOnce('c2Vzc2lvbg==');

    await expect(secureSessionStorage.getItem('heimvis.auth')).rejects.toBe(locked);
    expect(AsyncStorage.removeItem).not.toHaveBeenCalled();
    expect(SecureStore.deleteItemAsync).not.toHaveBeenCalled();

    await expect(secureSessionStorage.getItem('heimvis.auth')).resolves.toBe('session');
  });

  it('discards ciphertext when the Keychain reports that the key is missing', async () => {
    jest.mocked(SecureStore.getItemAsync).mockResolvedValueOnce(null);

    await expect(secureSessionStorage.getItem('heimvis.auth')).resolves.toBeNull();
    expect(AsyncStorage.removeItem).toHaveBeenCalledWith('heimvis.enc.heimvis.auth');
  });

  it('discards a session when the stored key is invalid', async () => {
    jest.mocked(SecureStore.getItemAsync).mockResolvedValueOnce('invalid key');
    jest.mocked(AESEncryptionKey.import).mockRejectedValueOnce(new Error('Invalid key'));

    await expect(secureSessionStorage.getItem('heimvis.auth')).resolves.toBeNull();
    expect(AsyncStorage.removeItem).toHaveBeenCalledWith('heimvis.enc.heimvis.auth');
  });
});
