import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView
} from 'react-native';
import { Asset } from 'expo-asset';
import { InferenceSession } from 'onnxruntime-react-native';

export default function App() {
  const [status, setStatus] = useState('AI model ready to test');

  const loadModel = async () => {
    try {
      setStatus('Loading tomato AI model...');

      const assets = await Asset.loadAsync(
        require('./assets/best.onnx')
      );

      const modelPath = assets[0].localUri;

      if (!modelPath) {
        throw new Error('Model file path not found');
      }

      const session = await InferenceSession.create(modelPath);

      setStatus(
        'SUCCESS! Model loaded!\nInputs: ' +
        session.inputNames.join(', ') +
        '\nOutputs: ' +
        session.outputNames.join(', ')
      );
    } catch (error) {
      setStatus('Model error: ' + String(error));
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>🍅 TomatoVision AI</Text>
      <Text style={styles.status}>{status}</Text>

      <TouchableOpacity style={styles.button} onPress={loadModel}>
        <Text style={styles.buttonText}>Test AI Model</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 25,
    backgroundColor: '#f4fff4'
  },
  title: {
    fontSize: 27,
    fontWeight: 'bold',
    color: '#16833b',
    marginBottom: 30
  },
  status: {
    fontSize: 15,
    color: '#333',
    textAlign: 'center',
    marginBottom: 30
  },
  button: {
    backgroundColor: '#16833b',
    padding: 18,
    borderRadius: 12
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 17
  }
});
