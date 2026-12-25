import { useMemo } from 'react';
import { Line } from '@react-three/drei';
import { buildOrbitPathPoints } from '../data/solarSystemAdapter';

interface OrbitalPathProps {
  orbitRadius: number;
  inclinationDeg: number;
  isSelected: boolean;
  accentColor: string;
}

export function OrbitalPath({
  orbitRadius,
  inclinationDeg,
  isSelected,
  accentColor,
}: OrbitalPathProps) {
  const points = useMemo(
    () => buildOrbitPathPoints(orbitRadius, inclinationDeg, 128),
    [orbitRadius, inclinationDeg],
  );

  return (
    <Line
      points={points}
      color={isSelected ? accentColor : '#9AA6C1'}
      transparent
      opacity={isSelected ? 0.68 : 0.16}
      lineWidth={isSelected ? 1.5 : 0.75}
    />
  );
}
