use std::ops::Range;

use super::Orientation;
use super::groove_line::GrooveLine;
use crate::bits::SquareSet;

#[derive(Clone, Copy, Debug)]
pub struct WallSlot {
    pub orientation: Orientation,
    pub anchor: u8,
    pub grooves: SquareSet,
    pub inner_corners: SquareSet,
    pub reached_corners: SquareSet,
    pub ends_on_board_edge: u32,
}

impl WallSlot {
    pub fn new(line: &GrooveLine, span: Range<u8>) -> Self {
        Self {
            orientation: line.orientation,
            anchor: line.square(span.start),
            grooves: line.squares(span.clone()),
            inner_corners: line.squares(span.start..span.end - 1),
            reached_corners: line.squares(reached_corner_offsets(line, &span)),
            ends_on_board_edge: count_ends_on_board_edge(line, &span),
        }
    }
}

fn reached_corner_offsets(line: &GrooveLine, span: &Range<u8>) -> Range<u8> {
    let first = span.start.saturating_sub(1);
    let last = (span.end - 1).min(line.last_corner());
    first..last + 1
}

fn count_ends_on_board_edge(line: &GrooveLine, span: &Range<u8>) -> u32 {
    u32::from(span.start == 0) + u32::from(span.end == line.square_count)
}
