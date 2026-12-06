package com.marlow.shop

import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.performClick
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class WishlistTest {
  @get:Rule val compose = createAndroidComposeRule<MainActivity>()

  private lateinit var app: MarlowRobot

  @Before
  fun setUp() {
    app = MarlowRobot(compose)
  }

  @Test
  fun savesTheClock() {
    app.openShop()
    app.openClock()
    if (app.exists("product-wishlist-add")) {
      app.node("product-wishlist-add").performClick()
      app.waitFor("product-wishlist-message")
    } else {
      app.scrollTo("product-wishlist-remove")
    }
    app.openTab("tab-wishlist")
    app.waitFor("wishlist-item-$CLOCK_SKU")
  }
}
