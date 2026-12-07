import { readConfig } from './config'

describe('settings of the server', () => {
  it('reads the address of the API', () => {
    expect(readConfig({ EXPO_PUBLIC_API_BASE_URL: ' http://localhost:8081/ ' }, true).apiBaseUrl).toBe('http://localhost:8081')
    expect(readConfig({ EXPO_PUBLIC_API_BASE_URL: 'https://api.example.test' }, false).apiBaseUrl).toBe('https://api.example.test')
    expect(readConfig({ EXPO_PUBLIC_API_BASE_URL: 'localhost:8081' }, true).apiBaseUrl).toBeNull()
    expect(readConfig({ EXPO_PUBLIC_API_BASE_URL: 'http://localhost:8081' }, false).apiBaseUrl).toBeNull()
    expect(readConfig({}, true).apiBaseUrl).toBeNull()
  })

  it('uses invented data only when asked for, and only while developing', () => {
    expect(readConfig({}, true).demo).toBe(false)
    expect(readConfig({ EXPO_PUBLIC_DEMO: 'true' }, true).demo).toBe(true)
    expect(readConfig({ EXPO_PUBLIC_DEMO: 'true' }, false).demo).toBe(false)
  })
})
