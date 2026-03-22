import {
  heightPercentageToDP,
  widthPercentageToDP,
} from "react-native-responsive-screen";
import { moderateScale, scale, verticalScale } from "react-native-size-matters";

export const wp = (value: number) => widthPercentageToDP(`${value}%`);
export const hp = (value: number) => heightPercentageToDP(`${value}%`);

// responsive font
export const rf = (value: number) => moderateScale(value);

// responsive spacing
export const rs = (value: number) => scale(value);
// responsive vertical spacing
export const rvs = (value: number) => verticalScale(value);
