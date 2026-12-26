use super::Orientation;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Direction {
    North,
    East,
    South,
    West,
}

impl Direction {
    pub const ALL: [Self; 4] = [Self::North, Self::East, Self::South, Self::West];

    pub fn sides(self) -> [Self; 2] {
        match self {
            Self::North | Self::South => [Self::West, Self::East],
            Self::East | Self::West => [Self::North, Self::South],
        }
    }

    pub fn crossed_orientation(self) -> Orientation {
        match self {
            Self::North | Self::South => Orientation::Horizontal,
            Self::East | Self::West => Orientation::Vertical,
        }
    }
}
