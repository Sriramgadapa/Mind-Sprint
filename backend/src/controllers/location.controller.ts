import { Controller, Post, Get, Body, Param, Query } from '@nestjs/common';
import { LocationService } from '../services/location.service';
import { TerritoryService } from '../services/territory.service';
import { LocationPoint } from '../entities/location-submission.entity';
import { appendFileSync, mkdirSync } from 'fs';
import { join, resolve } from 'path';

const LOG_PATH = join(process.cwd().replace(/[/\\]backend.*$/, '').replace(/[/\\]dist.*$/, ''), '.cursor', 'debug.log');
const log = (data: any) => {
    const logData = {...data, timestamp: Date.now(), cwd: process.cwd()};
    console.log('[DEBUG]', JSON.stringify(logData));
    try {
        const logDir = join(process.cwd().replace(/[/\\]backend.*$/, '').replace(/[/\\]dist.*$/, ''), '.cursor');
        mkdirSync(logDir, { recursive: true });
        appendFileSync(LOG_PATH, JSON.stringify(logData)+'\n');
    } catch(e) {
        console.error('[DEBUG LOG ERROR]', e, 'LOG_PATH:', LOG_PATH);
    }
};

class SubmitLocationDto {
    player_id: string;
    device_id: string;
    points: LocationPoint[];
    signature?: string;
    wifi_fingerprint?: string[];
    cell_towers?: string[];
}

@Controller('locations')
export class LocationController {
    constructor(
        private locationService: LocationService,
        private territoryService: TerritoryService,
    ) { }

    /**
     * POST /api/v1/locations
     * Submit GPS location batch
     */
    @Post()
    async submitLocation(@Body() dto: SubmitLocationDto) {
        // #region agent log
        log({location:'location.controller.ts:27',message:'Location submission endpoint called',data:{playerId:dto.player_id,pointsCount:dto.points?.length},sessionId:'debug-session',runId:'run1',hypothesisId:'F'});
        // #endregion
        try {
            // #region agent log
            log({location:'location.controller.ts:31',message:'Calling locationService.submitLocation',data:{playerId:dto.player_id,pointsCount:dto.points?.length},sessionId:'debug-session',runId:'run1',hypothesisId:'F'});
            // #endregion
            // Save location submission
            const submission = await this.locationService.submitLocation(
                dto.player_id,
                dto.device_id,
                dto.points,
                dto.signature,
            );

            // #region agent log
            log({location:'location.controller.ts:40',message:'Converting points to H3 cells',data:{submissionId:submission.id,pointsCount:dto.points?.length},sessionId:'debug-session',runId:'run1',hypothesisId:'F'});
            // #endregion
            // Convert to H3 cells
            const h3Cells = this.locationService.convertToH3Cells(dto.points);

            // #region agent log
            log({location:'location.controller.ts:44',message:'Calling territoryService.claimCells',data:{h3CellsCount:h3Cells.length},sessionId:'debug-session',runId:'run1',hypothesisId:'F'});
            // #endregion
            // Claim/update territory
            const result = await this.territoryService.claimCells(
                dto.player_id,
                h3Cells,
                {
                    // TODO: Reverse geocode to get city/state/country
                    city: 'Unknown',
                    state: 'Unknown',
                    country: 'Unknown',
                },
            );

            // #region agent log
            log({location:'location.controller.ts:56',message:'Location submission completed',data:{claimed:result.claimed,captured:result.captured,defended:result.defended},sessionId:'debug-session',runId:'run1',hypothesisId:'F'});
            // #endregion

            return {
                success: true,
                submission_id: submission.id,
                cells_processed: h3Cells.length,
                claimed: result.claimed,
                captured: result.captured,
                defended: result.defended,
                suspicious: submission.suspiciousFlags !== null,
            };
        } catch (error) {
            // #region agent log
            log({location:'location.controller.ts:66',message:'Location submission error',data:{errorMessage:error.message,errorType:error.constructor.name},sessionId:'debug-session',runId:'run1',hypothesisId:'F'});
            // #endregion
            return {
                success: false,
                error: error.message,
            };
        }
    }

    /**
     * GET /api/v1/locations/paths/:userId
     * Get user's walking paths
     */
    @Get('paths/:userId')
    async getUserPaths(@Param('userId') userId: string) {
        // TODO: Implement
        return { message: 'Not implemented yet' };
    }
}
