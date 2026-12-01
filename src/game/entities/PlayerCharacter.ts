import Phaser from "phaser";
import { FacingDirection } from "@/types/game.types";

export class PlayerCharacter {
  public readonly sprite: Phaser.Physics.Arcade.Image;
  private readonly facingIndicator: Phaser.GameObjects.Rectangle;
  private readonly nameTag: Phaser.GameObjects.Text;
  private facing: FacingDirection = "DOWN";
  private walkAnimPhase = 0;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    radius: number,
    textureKey = "ttst_player_tex"
  ) {
    this.sprite = scene.physics.add.image(x, y, textureKey);
    this.sprite.setCollideWorldBounds(true);
    this.sprite.setDepth(10);

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setCircle(radius, 12 - radius, 12 - radius);

    this.facingIndicator = scene.add.rectangle(x, y + 9, 8, 4, 0xfacc15, 1);
    this.facingIndicator.setDepth(11);

    this.nameTag = scene.add
      .text(x, y - 24, "PETUGAS", {
        fontFamily: "monospace",
        fontSize: "11px",
        color: "#f8fafc",
        backgroundColor: "#0f172acc",
        padding: { x: 4, y: 1 },
      })
      .setOrigin(0.5)
      .setDepth(11);
  }

  public get x(): number {
    return this.sprite.x;
  }

  public get y(): number {
    return this.sprite.y;
  }

  public getFacing(): FacingDirection {
    return this.facing;
  }

  public moveWithVector(
    vx: number,
    vy: number,
    speedPxPerSec: number,
    deltaMs: number
  ): boolean {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body | undefined;
    if (!body) {
      return false;
    }

    const mag = Math.hypot(vx, vy);
    const isMoving = mag > 0.05;

    if (isMoving) {
      const nx = vx / mag;
      const ny = vy / mag;
      body.setVelocity(nx * speedPxPerSec, ny * speedPxPerSec);

      if (Math.abs(nx) > Math.abs(ny)) {
        this.facing = nx > 0 ? "RIGHT" : "LEFT";
      } else {
        this.facing = ny > 0 ? "DOWN" : "UP";
      }

      this.walkAnimPhase += (deltaMs / 1000) * 14;
      const bobOffset = Math.sin(this.walkAnimPhase) * 2.2;
      this.sprite.setScale(
        1 + Math.sin(this.walkAnimPhase * 2) * 0.04,
        1 - Math.sin(this.walkAnimPhase * 2) * 0.04
      );
      this.syncVisuals(bobOffset);
      return true;
    }

    body.setVelocity(0, 0);
    this.walkAnimPhase = 0;
    this.sprite.setScale(1, 1);
    this.syncVisuals(0);
    return false;
  }

  public destroy(): void {
    this.facingIndicator.destroy();
    this.nameTag.destroy();
    this.sprite.destroy();
  }

  private syncVisuals(bobOffset: number): void {
    const px = this.sprite.x;
    const py = this.sprite.y + bobOffset;

    let ix = px;
    let iy = py;
    let iw = 8;
    let ih = 4;

    if (this.facing === "DOWN") {
      ix = px;
      iy = py + 9;
      iw = 8;
      ih = 4;
    } else if (this.facing === "UP") {
      ix = px;
      iy = py - 9;
      iw = 8;
      ih = 4;
    } else if (this.facing === "LEFT") {
      ix = px - 9;
      iy = py;
      iw = 4;
      ih = 8;
    } else {
      ix = px + 9;
      iy = py;
      iw = 4;
      ih = 8;
    }

    this.facingIndicator.setPosition(ix, iy);
    this.facingIndicator.setSize(iw, ih);
    this.nameTag.setPosition(px, py - 24);
  }
}
