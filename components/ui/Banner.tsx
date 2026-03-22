import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";

const Banner = () => {
  const image = require("@/assets/images/icon.png");

  return (
    <View>
      <View
        style={{
          gap: 10,
          flexDirection: "row",
          alignItems: "center",
        }}
      >
        <Image source={image} style={{ height: 50, width: 20 }} />

        <Text
          style={{
            fontSize: 20,
            color: "black",
            fontWeight: "600",
          }}
        >
          Housing Tv Africa
        </Text>
      </View>
    </View>
  );
};

export default Banner;

const styles = StyleSheet.create({});
