
import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, Image,
  ScrollView, StyleSheet, Alert
} from 'react-native';
import Svg, { Path, Rect, Text as SvgText } from 'react-native-svg';
import * as ImagePicker from 'expo-image-picker';
import { Asset } from 'expo-asset';
import { InferenceSession, Tensor } from 'onnxruntime-react-native';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import jpeg from 'jpeg-js';
import { toByteArray } from 'base64-js';

const names = ['Fully ripe', 'Ripening', 'Raw'];
const colors = ['#00D060', '#FFD000', '#FF6633'];

export default function App() {
  const [photo, setPhoto] = useState(null);
  const [detections, setDetections] = useState([]);
  const [result, setResult] = useState('Choose a tomato photo');
  const [busy, setBusy] = useState(false);

  const detect = async () => {
    try {
      setBusy(true);
      setDetections([]);

      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 1
      });

      if (picked.canceled) return;

      setPhoto(picked.assets[0].uri);
      setResult('Analysing tomato...');

      const asset = await Asset.loadAsync(require('./assets/best.onnx'));
      const session = await InferenceSession.create(asset[0].localUri);

      const resized = await manipulateAsync(
        picked.assets[0].uri,
        [{ resize: { width: 640, height: 640 } }],
        { format: SaveFormat.JPEG, base64: true, compress: 1 }
      );

      const pixels = jpeg.decode(
        toByteArray(resized.base64),
        { useTArray: true }
      ).data;

      const input = new Float32Array(3 * 640 * 640);

      for (let i = 0; i < 640 * 640; i++) {
        input[i] = pixels[i * 4] / 255;
        input[640 * 640 + i] = pixels[i * 4 + 1] / 255;
        input[2 * 640 * 640 + i] = pixels[i * 4 + 2] / 255;
      }

      const tensor = new Tensor('float32', input, [1, 3, 640, 640]);
      const output = await session.run({ images: tensor });

      const data = output.output0.data;
      const proto = output.output1.data;

      const candidates = [];

      for (let i = 0; i < 8400; i++) {
        let classId = 0;
        let confidence = 0;

        for (let c = 0; c < 3; c++) {
          const score = data[(4 + c) * 8400 + i];
          if (score > confidence) {
            confidence = score;
            classId = c;
          }
        }

        if (confidence >= 0.50) {
          const cx = data[i];
          const cy = data[8400 + i];
          const w = data[16800 + i];
          const h = data[25200 + i];

          candidates.push({
            classId, confidence,
            x: cx - w / 2,
            y: cy - h / 2,
            w, h, index: i
          });
        }
      }

      candidates.sort((a, b) => b.confidence - a.confidence);

      const kept = [];

      for (const d of candidates) {
        const overlaps = kept.some(k => {
          if (k.classId !== d.classId) return false;

          const x1 = Math.max(d.x, k.x);
          const y1 = Math.max(d.y, k.y);
          const x2 = Math.min(d.x + d.w, k.x + k.w);
          const y2 = Math.min(d.y + d.h, k.y + k.h);
          const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
          const union = d.w * d.h + k.w * k.h - inter;

          return union > 0 && inter / union > 0.45;
        });

        if (!overlaps && kept.length < 10) kept.push(d);
      }

      if (kept.length === 0) {
        setResult('No tomato detected.');
        Alert.alert(
          'No tomato detected 🍅',
          'Please select an image containing a tomato.'
        );
        return;
      }

      const results = kept.map(d => {
        let path = '';

        const left = Math.max(0, Math.floor(d.x / 4));
        const right = Math.min(160, Math.ceil((d.x + d.w) / 4));
        const top = Math.max(0, Math.floor(d.y / 4));
        const bottom = Math.min(160, Math.ceil((d.y + d.h) / 4));

        for (let y = top; y < bottom; y++) {
          let runStart = -1;

          for (let x = left; x <= right; x++) {
            let active = false;

            if (x < right) {
              let sum = 0;

              for (let k = 0; k < 32; k++) {
                sum +=
                  data[(7 + k) * 8400 + d.index] *
                  proto[(k * 160 + y) * 160 + x];
              }

              const probability = 1 / (1 + Math.exp(-sum));

              active =
                probability > 0.5 &&
                x * 4 >= d.x &&
                x * 4 <= d.x + d.w &&
                y * 4 >= d.y &&
                y * 4 <= d.y + d.h;
            }

            if (active && runStart === -1) runStart = x;

            if (!active && runStart !== -1) {
              const start = runStart * 4;
              const width = (x - runStart) * 4;

              path += `M${start},${y * 4}h${width}v4h-${width}z`;
              runStart = -1;
            }
          }
        }

        return { ...d, path };
      });

      setDetections(results);
      setResult(
        `${results.length} tomato(s) detected`
      );

    } catch (error) {
      setResult('Detection error: ' + String(error));
      Alert.alert('Detection error', String(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>🍅 TomatoVision AI</Text>
      <Text style={styles.subtitle}>
        Offline Tomato Segmentation
      </Text>

      <View style={styles.preview}>
        {photo ? (
          <>
            <Image source={{ uri: photo }} style={styles.image} />
            <Svg
              width="100%"
              height="100%"
              viewBox="0 0 640 640"
              style={styles.overlay}
            >
              {detections.map((d, i) => (
                <React.Fragment key={i}>
                  <Path
                    d={d.path}
                    fill={colors[d.classId]}
                    fillOpacity={0.4}
                  />
                  <Rect
                    x={d.x}
                    y={d.y}
                    width={d.w}
                    height={d.h}
                    stroke={colors[d.classId]}
                    strokeWidth="3"
                    fill="none"
                  />
                  <SvgText
                    x={Math.max(5, d.x)}
                    y={Math.max(22, d.y - 7)}
                    fill={colors[d.classId]}
                    fontSize="20"
                    fontWeight="bold"
                  >
                    {names[d.classId]} {(d.confidence * 100).toFixed(0)}%
                  </SvgText>
                </React.Fragment>
              ))}
            </Svg>
          </>
        ) : (
          <Text style={styles.placeholder}>Select a tomato photo</Text>
        )}
      </View>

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

      {detections.map((d, i) => (
        <Text key={i} style={styles.detail}>
          {names[d.classId]} — {(d.confidence * 100).toFixed(1)}%
        </Text>
      ))}

      <Text style={styles.footer}>
        Green: Fully ripe | Yellow: Ripening | Orange: Raw
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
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
  preview: {
    width: '100%',
    height: 320,
    backgroundColor: '#e2eee2',
    marginTop: 25,
    borderRadius: 15,
    overflow: 'hidden'
  },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'stretch'
  },
  overlay: {
    position: 'absolute',
    left: 0,
    top: 0
  },
  placeholder: {
    textAlign: 'center',
    marginTop: 145,
    color: '#555'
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
    fontWeight: 'bold',
    fontSize: 17
  },
  result: {
    fontSize: 18,
    marginTop: 20,
    textAlign: 'center',
    color: '#222'
  },
  detail: {
    marginTop: 8,
    fontSize: 16,
    fontWeight: 'bold'
  },
  footer: {
    marginTop: 25,
    textAlign: 'center',
    color: '#666'
  }
});
