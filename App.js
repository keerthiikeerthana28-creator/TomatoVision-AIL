import React from 'react';
import { View, Text } from 'react-native';

export default function App() {
  return (
    <View style={{
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: '#f4fff4'
    }}>
      <Text style={{
        fontSize: 26,
        fontWeight: 'bold',
        color: '#16833b'
      }}>
        🍅 TomatoVision AI
      </Text>

      <Text>App is running successfully!</Text>
    </View>
  );
}
