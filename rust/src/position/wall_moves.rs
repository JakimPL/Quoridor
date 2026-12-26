use super::Position;
use crate::board::{Route, WallSlot};
use crate::geometry::Geometry;
use crate::rules::MAXIMUM_PLAYERS;

type KnownRoutes = [Option<Route>; MAXIMUM_PLAYERS];

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum WallVerdict {
    Legal,
    NoWallsLeft,
    Overlaps,
    Crosses,
    ClosesRoute(usize),
}

impl Position {
    pub fn wall_verdict(&self, geometry: &Geometry, slot: u16) -> WallVerdict {
        let slot = geometry.slot(slot);
        if !self.has_wall_to_place() {
            WallVerdict::NoWallsLeft
        } else if self.walls.overlap(slot) {
            WallVerdict::Overlaps
        } else if self.walls.cross(slot) {
            WallVerdict::Crosses
        } else {
            self.first_player_cut_off(geometry, slot).map_or(WallVerdict::Legal, WallVerdict::ClosesRoute)
        }
    }

    pub fn for_each_legal_wall(&self, geometry: &Geometry, mut visit: impl FnMut(u16)) {
        if !self.has_wall_to_place() {
            return;
        }
        let routes = self.known_routes(geometry);
        for (index, slot) in geometry.slots.iter().enumerate() {
            let fits = !self.walls.overlap(slot) && !self.walls.cross(slot);
            if fits && self.keeps_every_route(geometry, slot, &routes) {
                visit(index as u16);
            }
        }
    }

    fn has_wall_to_place(&self) -> bool {
        self.walls_left[self.side_to_move()] > 0
    }

    fn known_routes(&self, geometry: &Geometry) -> KnownRoutes {
        let mut routes = [None; MAXIMUM_PLAYERS];
        for (player, route) in routes.iter_mut().enumerate().take(geometry.player_count()) {
            *route = self.shortest_route(geometry, player);
        }
        routes
    }

    fn keeps_every_route(&self, geometry: &Geometry, slot: &WallSlot, routes: &KnownRoutes) -> bool {
        !self.walls.could_close_an_area_with(slot)
            || (0..geometry.player_count()).all(|player| {
                routes[player].is_some_and(|route| !cuts(slot, &route)) || self.keeps_a_route(geometry, slot, player)
            })
    }

    fn first_player_cut_off(&self, geometry: &Geometry, slot: &WallSlot) -> Option<usize> {
        (0..geometry.player_count()).find(|&player| !self.keeps_a_route(geometry, slot, player))
    }

    fn keeps_a_route(&self, geometry: &Geometry, slot: &WallSlot, player: usize) -> bool {
        self.walls.barriers().with(slot).connects(self.pawns[player], geometry.seats[player].goal)
    }
}

fn cuts(slot: &WallSlot, route: &Route) -> bool {
    route.crossed.along(slot.orientation) & slot.grooves != 0
}
