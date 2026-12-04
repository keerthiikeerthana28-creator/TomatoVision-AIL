
import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, Image, ScrollView, StyleSheet
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Asset } from 'expo-asset';
import { InferenceSession, Tensor } from 'onnxruntime-react-native';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import jpeg from 'jpeg-js';
import { toByteArray } from 'base64-js';

const names = ['Fully ripe', 'Ripening', 'Raw'];

export default function App() {
  const [photo, setPhoto] = useState(null);
  const [result, setResult] = useState('Choose a tomato photo');
  const [busy, setBusy] = useState(false);

  const detect = async () => {
    try {
      setBusy(true);
      setResult('Loading model...');

      const asset = await Asset.loadAsync(require('./assets/best.onnx'));
      const session = await InferenceSession.create(asset[0].localUri);

      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 1
      });

      if (picked.canceled) {
        setResult('No photo selected');
        return;
      }

      const uri = picked.assets[0].uri;
      setPhoto(uri);
      setResult('Analysing tomato...');

      const resized = await manipulateAsync(
        uri,
        [{ resize: { width: 640, height: 640 } }],
        { format: SaveFormat.JPEG, base64: true, compress: 1 }
      );

      const bytes = toByteArray(resized.base64);
      const decoded = jpeg.decode(bytes, { useTArray: true });
      const pixels = decoded.data;

      const input = new Float32Array(3 * 640 * 640);

      for (let y = 0; y < 640; y++) {
        for (let x = 0; x < 640; x++) {
          const p = (y * 640 + x) * 4;
          const i = y * 640 + x;
          input[i] = pixels[p] / 255;
          input[640 * 640 + i] = pixels[p + 1] / 255;
          input[2 * 640 * 640 + i] = pixels[p + 2] / 255;
        }
      }

      const tensor = new Tensor('float32', input, [1, 3, 640, 640]);
      const output = await session.run({ images: tensor });
      const data = output.output0.data;

      const detections = [];

      for (let i = 0; i < 8400; i++) {
        let bestClass = 0;
        let confidence = 0;

        for (let c = 0; c < 3; c++) {
          const score = data[(4 + c) * 8400 + i];
          if (score > confidence) {
            confidence = score;
            bestClass = c;
          }
        }

        if (confidence >= 0.25) {
          const cx = data[i];
          const cy = data[8400 + i];
          const w = data[2 * 8400 + i];
          const h = data[3 * 8400 + i];

          detections.push({
            classId: bestClass,
            confidence,
            x: cx - w / 2,
            y: cy - h / 2,
            w,
            h
          });
        }
      }

      detections.sort((a, b) => b.confidence - a.confidence);

      const kept = [];
      for (const d of detections) {
        const overlaps = kept.some(k => {
          const x1 = Math.max(d.x, k.x);
          const y1 = Math.max(d.y, k.y);
          const x2 = Math.min(d.x + d.w, k.x + k.w);
          const y2 = Math.min(d.y + d.h, k.y + k.h);
          const intersection = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
          const union = d.w * d.h + k.w * k.h - intersection;
          return union > 0 && intersection / union > 0.45;
        });

        if (!overlaps) kept.push(d);
      }

      if (kept.length === 0) {
        setResult('No tomatoes detected. Try another photo.');
      } else {
        setResult(
          kept.map((d, i) =>
            `Tomato ${i + 1}: ${names[d.classId]} — ${(d.confidence * 100).toFixed(1)}%`
          ).join('\n')
        );
      }

    } catch (e) {
      setResult('Detection error: ' + String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>🍅 TomatoVision AI</Text>
      <Text style={styles.subtitle}>Offline Tomato Ripeness Detection</Text>

      {photo && <Image source={{ uri: photo }} style={styles.image} />}

      <TouchableOpacity
        style={styles.button}
        onPress={detect}
        disabled={busy}
      >
        <Text style={styles.buttonText}>
          {busy ? 'Please wait...' : 'Choose Photo & Detect'}
        </Text>
      </TouchableOpacity>

      <Text style={styles.result}>{result}</Text>
      <Text style={styles.footer}>Works offline after installation</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 22,
    backgroundColor: '#f4fff4'
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#16833b'
  },
  subtitle: {
    marginTop: 8,
    color: '#555'
  },
  image: {
    width: '100%',
    height: 280,
    resizeMode: 'contain',
    marginVertical: 20
  },
  button: {
    backgroundColor: '#16833b',
    padding: 17,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
    marginTop: 25
  },
  buttonText: {
    color: 'white',
    fontSize: 17,
    fontWeight: 'bold'
  },
  result: {
    marginTop: 25,
    fontSize: 17,
    textAlign: 'center',
    color: '#222'
  },
  footer: {
    marginTop: 25,
    color: '#777'
  }
});
