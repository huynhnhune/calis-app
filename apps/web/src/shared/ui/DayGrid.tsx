import { Grid, type GridProps } from '@chakra-ui/react';

export function DayGrid(props: GridProps) {
  return <Grid templateColumns="repeat(7,minmax(0,1fr))" gap="2" {...props} />;
}
