use super::Position;
use crate::action::Orientation;
use crate::geometry::{Geometry, WallSlot};
use crate::routes::Route;
use crate::rules::MAXIMUM_PLAYERS;

/// Contacts a wall needs before it can close an area: one at each of two corners.
const CONTACTS_TO_CLOSE_AN_AREA: u32 = 2;

/// Whether a wall may be placed, and the first rule that forbids it.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum WallVerdict {
    Legal,
    NoWallsLeft,
    Overlaps,
    Crosses,
    /// The wall would take away the last route of this player.
    ClosesRoute(usize),
}

impl Position {
    /// Checks one wall against every placement rule, in the order the rules are written.
    pub fn wall_verdict(&self, geometry: &Geometry, slot: u16) -> WallVerdict {
        let slot = &geometry.slots[usize::from(slot)];
        if self.walls_left[self.side_to_move()] == 0 {
            return WallVerdict::NoWallsLeft;
        }
        if self.overlaps(slot) {
            return WallVerdict::Overlaps;
        }
        if self.crosses(slot) {
            return WallVerdict::Crosses;
        }
        match self.player_cut_off_by(geometry, slot) {
            Some(player) => WallVerdict::ClosesRoute(player),
            None => WallVerdict::Legal,
        }
    }

    /// Calls the visitor with every wall slot the player to move may use.
    ///
    /// A full route search runs only for walls that could close an area and that also cut a known
    /// route. Any other wall leaves that route, or a detour around the wall, in place.
    pub fn for_each_legal_wall(&self, geometry: &Geometry, mut visit: impl FnMut(u16)) {
        if self.walls_left[self.side_to_move()] == 0 {
            return;
        }
        let mut routes = [Route::default(); MAXIMUM_PLAYERS];
        for (player, route) in routes.iter_mut().enumerate().take(geometry.player_count()) {
            *route = self.route(geometry, player).unwrap_or_default();
        }
        for (index, slot) in geometry.slots.iter().enumerate() {
            if self.overlaps(slot) || self.crosses(slot) {
                continue;
            }
            if !self.can_close_an_area(slot) || self.keeps_every_route(geometry, slot, &routes) {
                visit(index as u16);
            }
        }
    }

    pub(super) fn overlaps(&self, slot: &WallSlot) -> bool {
        let filled = match slot.orientation {
            Orientation::Horizontal => self.barriers.north,
            Orientation::Vertical => self.barriers.east,
        };
        filled & slot.grooves != 0
    }

    pub(super) fn crosses(&self, slot: &WallSlot) -> bool {
        let forbidden = match slot.orientation {
            Orientation::Horizontal => self.vertical_corners,
            Orientation::Vertical => self.horizontal_corners,
        };
        forbidden & slot.inner_corners != 0
    }

    /// Tells whether the wall meets other walls or the edge at two corners or more.
    ///
    /// A wall with fewer contacts can always be walked around.
    fn can_close_an_area(&self, slot: &WallSlot) -> bool {
        let contacts = (self.touched_corners & slot.corners).count_ones() + slot.edge_contacts;
        contacts >= CONTACTS_TO_CLOSE_AN_AREA
    }

    fn keeps_every_route(&self, geometry: &Geometry, slot: &WallSlot, routes: &[Route; MAXIMUM_PLAYERS]) -> bool {
        let barriers = self.barriers_with(slot);
        (0..geometry.player_count()).all(|player| {
            let route = match slot.orientation {
                Orientation::Horizontal => routes[player].north,
                Orientation::Vertical => routes[player].east,
            };
            route & slot.grooves == 0 || barriers.reaches(self.pawns[player], geometry.goals[player])
        })
    }

    /// Finds the first player, in turn order, who would lose their last route to the wall.
    fn player_cut_off_by(&self, geometry: &Geometry, slot: &WallSlot) -> Option<usize> {
        let barriers = self.barriers_with(slot);
        (0..geometry.player_count()).find(|&player| !barriers.reaches(self.pawns[player], geometry.goals[player]))
    }
}
