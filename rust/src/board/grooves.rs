use crate::bits::SquareSet;

#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub enum Orientation {
    Horizontal,
    Vertical,
}

impl Orientation {
    pub fn perpendicular(self) -> Self {
        match self {
            Self::Horizontal => Self::Vertical,
            Self::Vertical => Self::Horizontal,
        }
    }
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
pub struct Grooves {
    pub horizontal: SquareSet,
    pub vertical: SquareSet,
}

impl Grooves {
    #[inline]
    pub fn along(&self, orientation: Orientation) -> SquareSet {
        match orientation {
            Orientation::Horizontal => self.horizontal,
            Orientation::Vertical => self.vertical,
        }
    }

    #[inline]
    pub fn add(&mut self, orientation: Orientation, grooves: SquareSet) {
        match orientation {
            Orientation::Horizontal => self.horizontal |= grooves,
            Orientation::Vertical => self.vertical |= grooves,
        }
    }
}
