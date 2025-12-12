import { Controller, Get, Param, Query } from '@nestjs/common';
import { TerritoryService } from '../services/territory.service';
import { Public } from '../auth/jwt-auth.guard';

@Controller('territories')
export class TerritoryController {
    constructor(private territoryService: TerritoryService) { }

    /**
     * GET /api/v1/territories/user/:userId
     * Get user's territories
     */
    @Get('user/:userId')
    @Public()
    async getUserTerritories(@Param('userId') userId: string) {
        const cells = await this.territoryService.getPlayerCells(userId);

        return {
            player_id: userId,
            cells: cells.map(c => ({
                h3_index: c.h3Index,
                area_m2: c.areaM2,
                owner_since: c.ownerSince,
                last_walk: c.lastWalk,
                status: c.status,
            })),
            total_cells: cells.length,
            total_area_m2: cells.reduce((sum, c) => sum + c.areaM2, 0),
        };
    }

    /**
     * GET /api/v1/territories/area
     * Get territories in map bounds
     */
    @Get('area')
    @Public()
    async getTerritoriesInArea(
        @Query('minLat') minLat: string,
        @Query('minLon') minLon: string,
        @Query('maxLat') maxLat: string,
        @Query('maxLon') maxLon: string,
    ) {
        const cells = await this.territoryService.getCellsInBounds(
            parseFloat(minLat),
            parseFloat(minLon),
            parseFloat(maxLat),
            parseFloat(maxLon),
        );

        return {
            cells: cells.map(c => ({
                h3: c.h3Index,
                owner: c.ownerId,
                status: c.status,
                last_walk: c.lastWalk,
            })),
            count: cells.length,
        };
    }

    /**
     * GET /api/v1/territories/stats/:userId
     * Get territory statistics
     */
    @Get('stats/:userId')
    @Public()
    async getTerritoryStats(@Param('userId') userId: string) {
        const cells = await this.territoryService.getPlayerCells(userId);

        return {
            player_id: userId,
            total_cells: cells.length,
            total_area_m2: cells.reduce((sum, c) => sum + c.areaM2, 0),
            total_area_km2: cells.reduce((sum, c) => sum + c.areaM2, 0) / 1000000,
            // TODO: Add rank, defense streak, etc.
        };
    }
}
