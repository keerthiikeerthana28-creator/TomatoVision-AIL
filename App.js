
import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  SafeAreaView
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';

export default function App() {
  const [photo, setPhoto] = useState(null);

  const choosePhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 1
    });

    if (!result.canceled) {
      setPhoto(result.assets[0].uri);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>🍅 TomatoVision AI</Text>
      <Text style={styles.subtitle}>
        Offline Tomato Ripeness Detection
      </Text>

      <View style={styles.preview}>
        {photo ? (
          <Image source={{ uri: photo }} style={styles.image} />
        ) : (
          <Text style={styles.placeholder}>
            Select a tomato image to begin
          </Text>
        )}
      </View>

      <TouchableOpacity
        style={styles.button}
        onPress={choosePhoto}
      >
        <Text style={styles.buttonText}>Choose Tomato Image</Text>
      </TouchableOpacity>

      <Text style={styles.info}>
        Ripeness stages: Raw • Ripening • Fully ripe
      </Text>

      <Text style={styles.note}>
        AI detection will be connected in the next step.
      </Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f4fff4',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#16833b'
  },
  subtitle: {
    fontSize: 15,
    marginTop: 8,
    color: '#555'
  },
  preview: {
    width: '100%',
    height: 300,
    backgroundColor: '#e2eee2',
    borderRadius: 18,
    marginVertical: 30,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden'
  },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain'
  },
  placeholder: {
    color: '#555',
    fontSize: 16
  },
  button: {
    backgroundColor: '#16833b',
    padding: 17,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center'
  },
  buttonText: {
    color: 'white',
    fontSize: 17,
    fontWeight: 'bold'
  },
  info: {
    marginTop: 25,
    fontSize: 15,
    color: '#333',
    textAlign: 'center'
  },
  note: {
    marginTop: 12,
    fontSize: 13,
    color: '#777'
  }
});
