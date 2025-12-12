import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LocationSubmission, LocationPoint } from '../entities/location-submission.entity';
import * as h3 from 'h3-js';
import * as turf from '@turf/turf';

@Injectable()
export class LocationService {
    constructor(
        @InjectRepository(LocationSubmission)
        private locationRepo: Repository<LocationSubmission>,
    ) { }

    /**
     * Submit GPS location batch from mobile client
     */
    async submitLocation(
        playerId: string,
        deviceId: string,
        points: LocationPoint[],
        signature?: string,
    ): Promise<LocationSubmission> {
        // Validate and filter points
        const validPoints = this.filterValidPoints(points);

        if (validPoints.length === 0) {
            throw new Error('No valid GPS points in submission');
        }

        // Detect suspicious activity
        const suspiciousFlags = this.detectSuspiciousActivity(validPoints);

        // Save submission
        const submission = this.locationRepo.create({
            playerId,
            deviceId,
            points: validPoints,
            signature,
            suspiciousFlags,
            processed: false,
        });

        return await this.locationRepo.save(submission);
    }

    /**
     * Filter out invalid GPS points
     */
    private filterValidPoints(points: LocationPoint[]): LocationPoint[] {
        const maxAccuracy = parseInt(process.env.MIN_GPS_ACCURACY_METERS) || 20;
        const maxSpeed = parseInt(process.env.MAX_WALKING_SPEED_KMH) || 15;

        return points.filter((point, index) => {
            // Check accuracy
            if (point.accuracy > maxAccuracy) {
                return false;
            }

            // Check speed if available
            if (point.speed && point.speed > maxSpeed) {
                return false;
            }

            // Check minimum distance from previous point
            if (index > 0) {
                const prevPoint = points[index - 1];
                const distance = this.calculateDistance(
                    prevPoint.lat,
                    prevPoint.lon,
                    point.lat,
                    point.lon,
                );

                const minDistance = parseInt(process.env.MIN_POINT_DISTANCE_METERS) || 3;
                if (distance < minDistance) {
                    return false; // Too close, likely jitter
                }
            }

            return true;
        });
    }

    /**
     * Detect suspicious activity for anti-cheat
     */
    private detectSuspiciousActivity(points: LocationPoint[]): any {
        const flags: any = {};

        for (let i = 1; i < points.length; i++) {
            const prev = points[i - 1];
            const curr = points[i];

            // Speed check
            const distance = this.calculateDistance(prev.lat, prev.lon, curr.lat, curr.lon);
            const timeDelta = (new Date(curr.timestamp).getTime() - new Date(prev.timestamp).getTime()) / 1000;
            const speed = (distance / timeDelta) * 3.6; // km/h

            if (speed > 15) {
                flags.speedViolation = true;
            }

            // Teleport detection (large jump in short time)
            if (distance > 100 && timeDelta < 10) {
                flags.teleportDetected = true;
            }

            // Identical coordinates (GPS spoof indicator)
            if (prev.lat === curr.lat && prev.lon === curr.lon) {
                flags.identicalCoordinates = true;
            }

            // Step count validation
            if (curr.steps !== undefined && prev.steps !== undefined) {
                const stepDiff = curr.steps - prev.steps;
                if (distance > 100 && stepDiff < 50) {
                    flags.lowStepCount = true;
                }
            }
        }

        return Object.keys(flags).length > 0 ? flags : null;
    }

    /**
     * Calculate distance between two GPS coordinates (Haversine formula)
     */
    private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
        const from = turf.point([lon1, lat1]);
        const to = turf.point([lon2, lat2]);
        return turf.distance(from, to, { units: 'meters' });
    }

    /**
     * Convert GPS polyline to H3 cells
     */
    convertToH3Cells(points: LocationPoint[]): string[] {
        const resolution = parseInt(process.env.H3_RESOLUTION) || 10;
        const bufferRadius = parseInt(process.env.BUFFER_RADIUS_METERS) || 5;

        // Create LineString from points
        const coordinates = points.map(p => [p.lon, p.lat]);
        const line = turf.lineString(coordinates);

        // Buffer the line
        const buffered = turf.buffer(line, bufferRadius, { units: 'meters' });

        // Get H3 cells covering the buffered polygon
        const cells = h3.polyfill(
            buffered.geometry.coordinates[0].map(coord => [coord[1], coord[0]]), // H3 expects [lat, lon]
            resolution,
            true,
        );

        return cells;
    }
}
