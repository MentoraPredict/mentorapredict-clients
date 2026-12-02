const { configure } = require('@testing-library/react-native')

// The first screen of a run waits for React Native to be compiled: one second is not enough.
configure({ asyncUtilTimeout: 10000 })
