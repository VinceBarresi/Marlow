package com.marlow.shop.ui.wishlist

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import com.marlow.shop.LocalSession
import com.marlow.shop.api.ApiError
import com.marlow.shop.model.WishlistItem
import com.marlow.shop.ui.product.ProductScreen
import com.marlow.shop.util.Money
import com.marlow.shop.util.a11y
import kotlinx.coroutines.launch

@Composable
fun WishlistScreen() {
  val nav = rememberNavController()
  NavHost(navController = nav, startDestination = "list") {
    composable("list") {
      WishlistList(onOpen = { sku -> nav.navigate("product/$sku") })
    }
    composable("product/{sku}") { entry ->
      val sku = entry.arguments?.getString("sku").orEmpty()
      ProductScreen(sku = sku, onBack = { nav.popBackStack() })
    }
  }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun WishlistList(onOpen: (String) -> Unit) {
  val api = LocalSession.current.client
  val scope = rememberCoroutineScope()
  var items by remember { mutableStateOf<List<WishlistItem>>(emptyList()) }
  var isLoading by remember { mutableStateOf(true) }
  var errorMessage by remember { mutableStateOf<String?>(null) }
  var pendingRemove by remember { mutableStateOf<String?>(null) }

  suspend fun reload() {
    isLoading = true
    try {
      items = api.wishlist().items
      errorMessage = null
    } catch (e: ApiError) {
      errorMessage = e.message
    } catch (e: Exception) {
      errorMessage = e.message
    } finally {
      isLoading = false
    }
  }

  LaunchedEffect(Unit) { reload() }

  Column(Modifier.fillMaxSize()) {
    TopAppBar(title = { Text("Wishlist", modifier = Modifier.a11y("wishlist-title")) })
    Box(Modifier.fillMaxSize()) {
      when {
        isLoading ->
          CircularProgressIndicator(
            Modifier.align(Alignment.Center).a11y("wishlist-loading"),
          )
        items.isEmpty() ->
          Text(
            "Your wishlist is empty. Browse the shop and save a product.",
            modifier =
            Modifier
              .align(Alignment.Center)
              .padding(24.dp)
              .a11y("wishlist-empty"),
          )
        else ->
          LazyColumn(verticalArrangement = Arrangement.spacedBy(4.dp)) {
            errorMessage?.let {
              item {
                Text(
                  it,
                  color = MaterialTheme.colorScheme.error,
                  modifier = Modifier.padding(16.dp).a11y("wishlist-error"),
                )
              }
            }
            items(items, key = { it.sku }) { item ->
              Row(
                Modifier
                  .fillMaxWidth()
                  .padding(horizontal = 16.dp, vertical = 12.dp)
                  .a11y("wishlist-item-${item.sku}"),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
              ) {
                Column(
                  Modifier
                    .weight(1f)
                    .clickable { onOpen(item.sku) }
                    .a11y("wishlist-link-${item.sku}"),
                ) {
                  Text(item.name, style = MaterialTheme.typography.titleMedium)
                  Text(
                    "${item.sku} · ${Money.format(item.priceCents)}",
                    style = MaterialTheme.typography.bodySmall,
                  )
                }
                Button(
                  onClick = { pendingRemove = item.sku },
                  modifier = Modifier.a11y("wishlist-remove-${item.sku}"),
                ) {
                  Text("Remove")
                }
              }
            }
          }
      }
    }
  }

  pendingRemove?.let { sku ->
    AlertDialog(
      onDismissRequest = { pendingRemove = null },
      title = { Text("Remove from wishlist?") },
      text = { Text("Remove $sku from your wishlist?") },
      confirmButton = {
        TextButton(
          onClick = {
            scope.launch {
              runCatching { api.removeWishlistItem(sku) }
              pendingRemove = null
              reload()
            }
          },
          modifier = Modifier.a11y("wishlist-confirm-remove"),
        ) { Text("Remove") }
      },
      dismissButton = {
        TextButton(
          onClick = { pendingRemove = null },
          modifier = Modifier.a11y("wishlist-confirm-cancel"),
        ) { Text("Cancel") }
      },
    )
  }
}
