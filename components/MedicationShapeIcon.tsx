import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { MedicationShape } from '../types';

interface MedicationShapeIconProps {
  shape: MedicationShape;
  size?: number;
  onPress?: () => void;
}

const MedicationShapeIcon: React.FC<MedicationShapeIconProps> = ({ 
  shape, 
  size = 40, 
  onPress 
}) => {
  const [rotateAnim] = React.useState(new Animated.Value(0));

  const handlePress = () => {
    if (!onPress) return;
    
    Animated.timing(rotateAnim, {
      toValue: 1,
      duration: 1000,
      useNativeDriver: true,
    }).start(() => {
      rotateAnim.setValue(0);
    });
    
    onPress();
  };

  const getIconName = () => {
    switch (shape) {
      case 'tablet':
        return 'medication';
      case 'capsule':
        return 'medication';
      case 'liquid':
        return 'local-drink';
      case 'inhaler':
        return 'air';
      case 'topical':
        return 'opacity';
      case 'other':
        return 'help-outline';
      default:
        return 'medication';
    }
  };

  const getIconColor = () => {
    switch (shape) {
      case 'tablet':
        return '#4CAF50';
      case 'capsule':
        return '#2196F3';
      case 'liquid':
        return '#FF9800';
      case 'inhaler':
        return '#9C27B0';
      case 'topical':
        return '#795548';
      case 'other':
        return '#607D8B';
      default:
        return '#757575';
    }
  };

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <TouchableOpacity onPress={handlePress} disabled={!onPress}>
      <Animated.View
        style={[
          styles.container,
          {
            width: size,
            height: size,
            transform: [{ rotate: spin }],
          },
        ]}
      >
        <MaterialIcons
          name={getIconName()}
          size={size * 0.8}
          color={getIconColor()}
        />
        {shape === 'capsule' && (
          <View style={[styles.capsuleIndicator, { backgroundColor: getIconColor() }]} />
        )}
        {shape === 'tablet' && (
          <View style={[styles.tabletScore, { backgroundColor: '#fff' }]} />
        )}
      </Animated.View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  capsuleIndicator: {
    position: 'absolute',
    width: 2,
    height: '60%',
    backgroundColor: '#fff',
    borderRadius: 1,
  },
  tabletScore: {
    position: 'absolute',
    width: '80%',
    height: 1,
    backgroundColor: '#fff',
    top: '50%',
  },
});

export default MedicationShapeIcon;